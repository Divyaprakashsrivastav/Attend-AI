"""Domain entities for authentication."""

from dataclasses import dataclass
from uuid import UUID

from app.infrastructure.database.enums import UserStatus


@dataclass(frozen=True, slots=True)
class AuthUser:
    """Authenticated user snapshot returned by the auth domain."""

    id: UUID
    email: str
    first_name: str
    last_name: str
    institution_id: UUID
    institution_name: str
    roles: tuple[str, ...]
    status: UserStatus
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

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"

    @property
    def primary_role(self) -> str:
        if "admin" in self.roles:
            return "admin"
        if "teacher" in self.roles:
            return "teacher"
        return "student"
