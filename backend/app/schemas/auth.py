"""Authentication request and response schemas."""

import re
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.infrastructure.database.enums import RoleSlug

_PASSWORD_LOWER = re.compile(r"[a-z]")
_PASSWORD_UPPER = re.compile(r"[A-Z]")
_PASSWORD_DIGIT = re.compile(r"[0-9]")


def validate_password_strength(password: str) -> str:
    """Match frontend password rules."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters")
    if not _PASSWORD_LOWER.search(password):
        raise ValueError("Password must include at least one lowercase letter")
    if not _PASSWORD_UPPER.search(password):
        raise ValueError("Password must include at least one uppercase letter")
    if not _PASSWORD_DIGIT.search(password):
        raise ValueError("Password must include at least one number")
    return password


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role: RoleSlug = Field(description="student or teacher")
    institution_name: str = Field(min_length=2, max_length=255)
    roll_number: str | None = Field(default=None, max_length=50)
    employee_id: str | None = Field(default=None, max_length=50)
    department: str | None = Field(default=None, max_length=100)
    semester: int | None = Field(default=None, ge=1, le=12)
    section: str | None = Field(default=None, max_length=20)

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: str | RoleSlug) -> RoleSlug:
        if isinstance(value, RoleSlug):
            return value
        normalized = str(value).lower().strip()
        if normalized == "admin":
            raise ValueError("Admin accounts cannot be self-registered")
        return RoleSlug(normalized)

    @field_validator("password")
    @classmethod
    def password_rules(cls, value: str) -> str:
        return validate_password_strength(value)

    @field_validator("roll_number", "employee_id", mode="before")
    @classmethod
    def strip_optional_ids(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = str(value).strip()
        return stripped or None

    @model_validator(mode="after")
    def validate_role_identifiers(self) -> "RegisterRequest":
        if self.role == RoleSlug.STUDENT and not self.roll_number:
            raise ValueError("Roll number is required for student registration")
        if self.role == RoleSlug.TEACHER and not self.employee_id:
            raise ValueError("Employee ID is required for teacher registration")
        if self.role == RoleSlug.STUDENT and self.employee_id:
            raise ValueError("Employee ID is only for teacher registration")
        if self.role == RoleSlug.TEACHER and self.roll_number:
            raise ValueError("Roll number is only for student registration")
        return self


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=10)


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def password_rules(cls, value: str) -> str:
        return validate_password_strength(value)


class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    full_name: str
    institution_id: UUID
    institution_name: str
    roles: list[str]
    primary_role: str
    status: str
    avatar_url: str | None = None
    roll_number: str | None = None
    employee_id: str | None = None
    semester: int | None = None
    section: str | None = None
    title: str | None = None
    department: str | None = None
    batch: str | None = None
    phone: str | None = None
    onboarding_completed: bool = False
    profile_completed: bool = False
    face_registered: bool = False
    device_registered: bool = False

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    user: UserResponse
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenRefreshResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class MessageResponse(BaseModel):
    message: str


class ForgotPasswordResponse(BaseModel):
    message: str
    reset_url: str | None = Field(
        default=None,
        description="Only returned in non-production environments",
    )


def user_to_response(user) -> UserResponse:
    """Map AuthUser entity to API response."""
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        full_name=user.full_name,
        institution_id=user.institution_id,
        institution_name=user.institution_name,
        roles=list(user.roles),
        primary_role=user.primary_role,
        status=user.status.value if hasattr(user.status, "value") else str(user.status),
        avatar_url=user.avatar_url,
        roll_number=user.roll_number,
        employee_id=user.employee_id,
        semester=user.semester,
        section=user.section,
        title=user.title,
        department=user.department,
        batch=user.batch,
        phone=user.phone,
        onboarding_completed=user.onboarding_completed,
        profile_completed=user.profile_completed,
        face_registered=user.face_registered,
        device_registered=user.device_registered,
    )
