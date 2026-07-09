"""Auth repository port."""

from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from app.domain.entities.auth import AuthUser
from app.infrastructure.database.enums import RoleSlug, UserStatus
from app.infrastructure.database.models.password_reset_token import PasswordResetToken
from app.infrastructure.database.models.refresh_token import RefreshToken
from app.infrastructure.database.models.user import User


class AuthRepository(ABC):
    @abstractmethod
    def get_user_by_email(self, email: str) -> User | None: ...

    @abstractmethod
    def get_user_by_id(self, user_id: UUID) -> User | None: ...

    @abstractmethod
    def get_auth_user(self, user_id: UUID) -> AuthUser | None: ...

    @abstractmethod
    def create_institution(self, name: str, slug: str) -> UUID: ...

    @abstractmethod
    def get_institution_by_slug(self, slug: str) -> UUID | None: ...

    @abstractmethod
    def get_or_create_institution(self, name: str) -> UUID: ...

    @abstractmethod
    def get_role_id(self, institution_id: UUID, slug: RoleSlug) -> UUID | None: ...

    @abstractmethod
    def student_roll_exists(self, institution_id: UUID, roll_number: str) -> bool: ...

    @abstractmethod
    def teacher_employee_exists(self, institution_id: UUID, employee_id: str) -> bool: ...

    @abstractmethod
    def create_user(
        self,
        *,
        institution_id: UUID,
        email: str,
        password_hash: str,
        first_name: str,
        last_name: str,
        role_slug: RoleSlug,
        roll_number: str | None = None,
        employee_id: str | None = None,
        status: UserStatus = UserStatus.ACTIVE,
    ) -> User: ...

    @abstractmethod
    def update_last_login(self, user_id: UUID, at: datetime) -> None: ...

    @abstractmethod
    def save_refresh_token(
        self,
        *,
        user_id: UUID,
        token_hash: str,
        jti: str,
        expires_at: datetime,
        user_agent: str | None,
        ip_address: str | None,
    ) -> RefreshToken: ...

    @abstractmethod
    def get_refresh_token_by_jti(self, jti: str) -> RefreshToken | None: ...

    @abstractmethod
    def revoke_refresh_token(self, token: RefreshToken, at: datetime) -> None: ...

    @abstractmethod
    def revoke_all_refresh_tokens(self, user_id: UUID, at: datetime) -> None: ...

    @abstractmethod
    def create_password_reset_token(
        self,
        *,
        user_id: UUID,
        token_hash: str,
        expires_at: datetime,
    ) -> PasswordResetToken: ...

    @abstractmethod
    def get_password_reset_by_hash(self, token_hash: str) -> PasswordResetToken | None: ...

    @abstractmethod
    def mark_password_reset_used(self, token: PasswordResetToken, at: datetime) -> None: ...

    @abstractmethod
    def update_password(self, user_id: UUID, password_hash: str) -> None: ...

    @abstractmethod
    def commit(self) -> None: ...

    @abstractmethod
    def rollback(self) -> None: ...
