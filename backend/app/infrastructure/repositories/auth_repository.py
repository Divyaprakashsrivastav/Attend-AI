"""SQLAlchemy auth repository implementation."""

from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.utils import slugify
from app.domain.entities.auth import AuthUser
from app.domain.repositories.auth_repository import AuthRepository
from app.infrastructure.database.enums import InstitutionType, RoleSlug, UserStatus
from app.infrastructure.database.models.institution import Institution
from app.infrastructure.database.models.password_reset_token import PasswordResetToken
from app.infrastructure.database.models.refresh_token import RefreshToken
from app.infrastructure.database.models.role import Role
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.teacher import Teacher
from app.infrastructure.database.models.user import User
from app.infrastructure.database.models.user_role import UserRole


class SqlAlchemyAuthRepository(AuthRepository):
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_user_by_email(self, email: str) -> User | None:
        stmt = (
            select(User)
            .options(
                joinedload(User.user_roles).joinedload(UserRole.role),
                joinedload(User.student).joinedload(Student.registered_devices),
                joinedload(User.teacher),
            )
            .where(User.email == email.lower())
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def get_user_by_id(self, user_id: UUID) -> User | None:
        stmt = (
            select(User)
            .options(
                joinedload(User.user_roles).joinedload(UserRole.role),
                joinedload(User.student).joinedload(Student.registered_devices),
                joinedload(User.teacher),
            )
            .where(User.id == user_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def get_auth_user(self, user_id: UUID) -> AuthUser | None:
        user = self.get_user_by_id(user_id)
        if user is None:
            return None
        return self._to_auth_user(user)

    def create_institution(self, name: str, slug: str) -> UUID:
        institution = Institution(
            name=name,
            slug=slug,
            type=InstitutionType.UNIVERSITY,
        )
        self._session.add(institution)
        self._session.flush()
        self._ensure_system_roles(institution.id)
        return institution.id

    def get_institution_by_slug(self, slug: str) -> UUID | None:
        stmt = select(Institution.id).where(Institution.slug == slug)
        return self._session.scalar(stmt)

    def get_role_id(self, institution_id: UUID, slug: RoleSlug) -> UUID | None:
        stmt = select(Role.id).where(
            Role.institution_id == institution_id,
            Role.slug == slug.value,
        )
        return self._session.scalar(stmt)

    def student_roll_exists(self, institution_id: UUID, roll_number: str) -> bool:
        stmt = select(Student.id).where(
            Student.institution_id == institution_id,
            Student.roll_number == roll_number.strip().upper(),
        )
        return self._session.scalar(stmt) is not None

    def teacher_employee_exists(self, institution_id: UUID, employee_id: str) -> bool:
        stmt = select(Teacher.id).where(
            Teacher.institution_id == institution_id,
            Teacher.employee_id == employee_id.strip().upper(),
        )
        return self._session.scalar(stmt) is not None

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
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
        status: UserStatus = UserStatus.ACTIVE,
    ) -> User:
        user = User(
            institution_id=institution_id,
            email=email.lower(),
            password_hash=password_hash,
            first_name=first_name,
            last_name=last_name,
            status=status,
            email_verified_at=datetime.now(UTC),
        )
        self._session.add(user)
        self._session.flush()

        role_id = self.get_role_id(institution_id, role_slug)
        if role_id is None:
            self._ensure_system_roles(institution_id)
            role_id = self.get_role_id(institution_id, role_slug)
        if role_id is None:
            raise ValueError(f"Role {role_slug.value} not found for institution")

        self._session.add(UserRole(user_id=user.id, role_id=role_id))

        if role_slug == RoleSlug.STUDENT:
            self._session.add(
                Student(
                    user_id=user.id,
                    institution_id=institution_id,
                    roll_number=(roll_number or f"STU-{uuid4().hex[:8].upper()}").strip().upper(),
                    department=department.strip() if department else None,
                    semester=semester,
                    section=section.strip().upper() if section else None,
                )
            )
        elif role_slug == RoleSlug.TEACHER:
            self._session.add(
                Teacher(
                    user_id=user.id,
                    institution_id=institution_id,
                    employee_id=(employee_id or f"TCH-{uuid4().hex[:8].upper()}").strip().upper(),
                )
            )

        self._session.flush()
        return user

    def update_last_login(self, user_id: UUID, at: datetime) -> None:
        user = self._session.get(User, user_id)
        if user:
            user.last_login_at = at

    def save_refresh_token(
        self,
        *,
        user_id: UUID,
        token_hash: str,
        jti: str,
        expires_at: datetime,
        user_agent: str | None,
        ip_address: str | None,
    ) -> RefreshToken:
        token = RefreshToken(
            user_id=user_id,
            token_hash=token_hash,
            jti=jti,
            expires_at=expires_at,
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self._session.add(token)
        self._session.flush()
        return token

    def get_refresh_token_by_jti(self, jti: str) -> RefreshToken | None:
        stmt = select(RefreshToken).where(RefreshToken.jti == jti)
        return self._session.scalars(stmt).one_or_none()

    def revoke_refresh_token(self, token: RefreshToken, at: datetime) -> None:
        token.revoked_at = at

    def revoke_all_refresh_tokens(self, user_id: UUID, at: datetime) -> None:
        stmt = select(RefreshToken).where(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
        )
        for token in self._session.scalars(stmt):
            token.revoked_at = at

    def create_password_reset_token(
        self,
        *,
        user_id: UUID,
        token_hash: str,
        expires_at: datetime,
    ) -> PasswordResetToken:
        token = PasswordResetToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self._session.add(token)
        self._session.flush()
        return token

    def get_password_reset_by_hash(self, token_hash: str) -> PasswordResetToken | None:
        stmt = select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        return self._session.scalars(stmt).one_or_none()

    def mark_password_reset_used(self, token: PasswordResetToken, at: datetime) -> None:
        token.used_at = at

    def update_password(self, user_id: UUID, password_hash: str) -> None:
        user = self._session.get(User, user_id)
        if user:
            user.password_hash = password_hash

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    def _ensure_system_roles(self, institution_id: UUID) -> None:
        defaults = [
            ("Admin", RoleSlug.ADMIN.value, "Institution administrator"),
            ("Teacher", RoleSlug.TEACHER.value, "Teacher / instructor"),
            ("Student", RoleSlug.STUDENT.value, "Student"),
        ]
        for name, slug, description in defaults:
            exists = self.get_role_id(institution_id, RoleSlug(slug))
            if exists:
                continue
            self._session.add(
                Role(
                    institution_id=institution_id,
                    name=name,
                    slug=slug,
                    description=description,
                    is_system=True,
                )
            )
        self._session.flush()

    def _to_auth_user(self, user: User) -> AuthUser:
        institution = self._session.get(Institution, user.institution_id)
        roles = tuple(ur.role.slug for ur in user.user_roles if ur.role)

        roll_number: str | None = None
        employee_id: str | None = None
        semester: int | None = None
        section: str | None = None
        title: str | None = None
        department: str | None = None
        batch: str | None = None
        phone: str | None = user.phone
        onboarding_completed = False
        profile_completed = False
        face_registered = False
        device_registered = False

        if user.student is not None:
            roll_number = user.student.roll_number
            semester = user.student.semester
            section = user.student.section
            department = user.student.department
            batch = user.student.batch
            onboarding_completed = user.student.onboarding_completed
            profile_completed = user.student.profile_completed
            face_registered = user.student.face_registered
            device_registered = any(
                device.is_active for device in (user.student.registered_devices or [])
            )
        elif user.teacher is not None:
            employee_id = user.teacher.employee_id
            title = user.teacher.title

        return AuthUser(
            id=user.id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            institution_id=user.institution_id,
            institution_name=institution.name if institution else "",
            roles=roles,
            status=user.status,
            avatar_url=user.avatar_url,
            roll_number=roll_number,
            employee_id=employee_id,
            semester=semester,
            section=section,
            title=title,
            department=department,
            batch=batch,
            phone=phone,
            onboarding_completed=onboarding_completed,
            profile_completed=profile_completed,
            face_registered=face_registered,
            device_registered=device_registered,
        )

    def get_or_create_institution(self, name: str) -> UUID:
        slug = slugify(name)
        institution_id = self.get_institution_by_slug(slug)
        if institution_id:
            return institution_id
        return self.create_institution(name=name, slug=slug)
