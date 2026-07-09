"""Authentication use cases."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt

from app.core.config import Settings
from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError, ValidationError
from app.core.logging import get_logger
from app.core.security import (
    create_access_token,
    create_refresh_token_jwt,
    decode_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.core.utils import as_utc, slugify
from app.domain.entities.auth import AuthUser
from app.domain.repositories.auth_repository import AuthRepository
from app.infrastructure.database.enums import RoleSlug, UserStatus

logger = get_logger(__name__)


class AuthService:
    """Coordinates authentication workflows."""

    def __init__(self, repository: AuthRepository, settings: Settings) -> None:
        self._repo = repository
        self._settings = settings

    def register(
        self,
        *,
        email: str,
        password: str,
        first_name: str,
        last_name: str,
        role: RoleSlug,
        institution_name: str,
        roll_number: str | None = None,
        employee_id: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> tuple[AuthUser, str, str]:
        normalized_email = email.lower().strip()
        if self._repo.get_user_by_email(normalized_email):
            raise ConflictError(
                "An account with this email already exists",
                code="duplicate_email",
            )

        institution_id = self._repo.get_or_create_institution(institution_name.strip())

        if role == RoleSlug.STUDENT:
            assert roll_number is not None
            if self._repo.student_roll_exists(institution_id, roll_number):
                raise ConflictError(
                    "This roll number is already registered at this institution",
                    code="duplicate_roll_number",
                )
        elif role == RoleSlug.TEACHER:
            assert employee_id is not None
            if self._repo.teacher_employee_exists(institution_id, employee_id):
                raise ConflictError(
                    "This employee ID is already registered at this institution",
                    code="duplicate_employee_id",
                )

        password_hash = hash_password(password)
        try:
            user = self._repo.create_user(
                institution_id=institution_id,
                email=normalized_email,
                password_hash=password_hash,
                first_name=first_name.strip(),
                last_name=last_name.strip(),
                role_slug=role,
                roll_number=roll_number,
                employee_id=employee_id,
                department=department,
                semester=semester,
                section=section,
                status=UserStatus.ACTIVE,
            )
        except ValueError as exc:
            self._repo.rollback()
            raise ValidationError(str(exc)) from exc
        auth_user = self._repo.get_auth_user(user.id)
        if auth_user is None:
            raise NotFoundError("User could not be loaded after registration")

        access_token, refresh_token = self._issue_token_pair(
            auth_user,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self._repo.commit()
        logger.info("User registered", extra={"user_id": str(user.id), "role": role.value})
        return auth_user, access_token, refresh_token

    def login(
        self,
        *,
        email: str,
        password: str,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> tuple[AuthUser, str, str]:
        user = self._repo.get_user_by_email(email.lower().strip())
        if user is None or not verify_password(password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")

        if user.status != UserStatus.ACTIVE:
            raise UnauthorizedError("Account is not active")

        self._repo.update_last_login(user.id, datetime.now(UTC))
        auth_user = self._repo.get_auth_user(user.id)
        if auth_user is None:
            raise NotFoundError("User not found")

        access_token, refresh_token = self._issue_token_pair(
            auth_user,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self._repo.commit()
        logger.info("User logged in", extra={"user_id": str(user.id)})
        return auth_user, access_token, refresh_token

    def refresh(
        self,
        *,
        refresh_token: str,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> tuple[AuthUser, str, str]:
        try:
            payload = decode_token(refresh_token, self._settings)
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid refresh token") from exc

        if payload.get("type") != "refresh":
            raise UnauthorizedError("Invalid token type")

        jti = payload.get("jti")
        user_id = payload.get("sub")
        if not jti or not user_id:
            raise UnauthorizedError("Invalid refresh token")

        stored = self._repo.get_refresh_token_by_jti(jti)
        if stored is None or stored.revoked_at is not None:
            raise UnauthorizedError("Refresh token revoked")
        if as_utc(stored.expires_at) < datetime.now(UTC):
            raise UnauthorizedError("Refresh token expired")
        if str(stored.user_id) != str(user_id):
            raise UnauthorizedError("Refresh token mismatch")

        self._repo.revoke_refresh_token(stored, datetime.now(UTC))
        auth_user = self._repo.get_auth_user(UUID(user_id))
        if auth_user is None or auth_user.status != UserStatus.ACTIVE:
            raise UnauthorizedError("User not found or inactive")

        access_token, new_refresh = self._issue_token_pair(
            auth_user,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self._repo.commit()
        return auth_user, access_token, new_refresh

    def logout(self, *, refresh_token: str | None) -> None:
        if not refresh_token:
            return
        try:
            payload = decode_token(refresh_token, self._settings)
        except jwt.PyJWTError:
            return
        jti = payload.get("jti")
        if not jti:
            return
        stored = self._repo.get_refresh_token_by_jti(jti)
        if stored and stored.revoked_at is None:
            self._repo.revoke_refresh_token(stored, datetime.now(UTC))
            self._repo.commit()
            logger.info("User logged out", extra={"user_id": str(stored.user_id)})

    def forgot_password(self, *, email: str) -> str | None:
        """Request password reset. Returns reset URL in development only."""
        user = self._repo.get_user_by_email(email.lower().strip())
        if user is None:
            logger.info("Password reset requested for unknown email")
            return None

        raw_token = generate_opaque_token()
        expires_at = datetime.now(UTC) + timedelta(
            hours=self._settings.password_reset_token_expire_hours
        )
        self._repo.create_password_reset_token(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
        self._repo.commit()

        reset_url = f"{self._settings.frontend_url}/reset-password?token={raw_token}"
        logger.info("Password reset token created", extra={"user_id": str(user.id)})
        if not self._settings.is_production:
            return reset_url
        return None

    def reset_password(self, *, token: str, new_password: str) -> None:
        token_hash = hash_token(token)
        reset_record = self._repo.get_password_reset_by_hash(token_hash)
        if reset_record is None or not reset_record.is_valid:
            raise UnauthorizedError("Invalid or expired reset token")

        self._repo.update_password(reset_record.user_id, hash_password(new_password))
        self._repo.mark_password_reset_used(reset_record, datetime.now(UTC))
        self._repo.revoke_all_refresh_tokens(reset_record.user_id, datetime.now(UTC))
        self._repo.commit()
        logger.info("Password reset completed", extra={"user_id": str(reset_record.user_id)})

    def get_current_user(self, user_id: UUID) -> AuthUser:
        auth_user = self._repo.get_auth_user(user_id)
        if auth_user is None:
            raise NotFoundError("User not found")
        if auth_user.status != UserStatus.ACTIVE:
            raise UnauthorizedError("Account is not active")
        return auth_user

    def _issue_token_pair(
        self,
        auth_user: AuthUser,
        *,
        user_agent: str | None,
        ip_address: str | None,
    ) -> tuple[str, str]:
        claims = {
            "email": auth_user.email,
            "roles": list(auth_user.roles),
            "institution_id": str(auth_user.institution_id),
        }
        access_token = create_access_token(
            str(auth_user.id),
            self._settings,
            extra_claims=claims,
        )
        refresh_token, jti, expires_at = create_refresh_token_jwt(
            str(auth_user.id),
            self._settings,
        )
        self._repo.save_refresh_token(
            user_id=auth_user.id,
            token_hash=hash_token(refresh_token),
            jti=jti,
            expires_at=expires_at,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        return access_token, refresh_token
