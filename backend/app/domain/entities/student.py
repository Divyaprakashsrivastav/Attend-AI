"""Student profile domain entity."""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass(frozen=True, slots=True)
class StudentProfile:
    """Student onboarding profile snapshot."""

    student_id: UUID
    user_id: UUID
    email: str
    first_name: str
    last_name: str
    institution_name: str
    roll_number: str
    phone: str | None
    avatar_url: str | None
    department: str | None
    semester: int | None
    section: str | None
    batch: str | None
    emergency_contact_name: str | None
    emergency_contact_phone: str | None
    onboarding_completed: bool
    profile_completed: bool
    face_registered: bool
    face_registered_at: datetime | None
    device_registered: bool

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"


@dataclass(frozen=True, slots=True)
class StudentFaceRegistrationStatus:
    student_id: UUID
    face_registered: bool
    registered_at: datetime | None
