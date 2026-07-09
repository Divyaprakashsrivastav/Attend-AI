"""Student profile and onboarding schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class StudentProfileResponse(BaseModel):
    student_id: UUID
    user_id: UUID
    email: str
    first_name: str
    last_name: str
    full_name: str
    institution_name: str
    roll_number: str
    phone: str | None = None
    avatar_url: str | None = None
    department: str | None = None
    semester: int | None = None
    section: str | None = None
    batch: str | None = None
    emergency_contact_name: str | None = None
    emergency_contact_phone: str | None = None
    onboarding_completed: bool
    profile_completed: bool
    face_registered: bool
    face_registered_at: datetime | None = None
    device_registered: bool

    model_config = {"from_attributes": True}


class StudentProfileUpdateRequest(BaseModel):
    phone: str | None = Field(default=None, max_length=50)
    avatar_url: str | None = None
    department: str | None = Field(default=None, max_length=100)
    semester: int | None = Field(default=None, ge=1, le=12)
    section: str | None = Field(default=None, max_length=10)
    batch: str | None = Field(default=None, max_length=50)
    emergency_contact_name: str | None = Field(default=None, max_length=100)
    emergency_contact_phone: str | None = Field(default=None, max_length=50)
    face_registered: bool | None = None

    @field_validator("phone", "department", "section", "batch", mode="before")
    @classmethod
    def strip_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = str(value).strip()
        return stripped or None


class DeviceRegisterRequest(BaseModel):
    fingerprint: str = Field(min_length=16, max_length=128)
    browser: str = Field(min_length=1, max_length=100)
    platform: str = Field(min_length=1, max_length=100)
    user_agent: str | None = Field(default=None, max_length=500)


class OnboardingCompleteResponse(BaseModel):
    message: str
    profile: StudentProfileResponse


class FaceRegistrationCaptureRequest(BaseModel):
    angle: str = Field(min_length=2, max_length=20)
    image_data_url: str = Field(min_length=32)
    face_count: int = Field(ge=0, le=5)
    detection_confidence: float | None = Field(default=None, ge=0, le=1)
    captured_at: datetime | None = None
    bounding_box: dict | None = None

    @field_validator("angle")
    @classmethod
    def normalize_angle(cls, value: str) -> str:
        return value.strip().lower()


class StudentFaceRegisterRequest(BaseModel):
    captures: list[FaceRegistrationCaptureRequest] = Field(min_length=5, max_length=5)


class StudentFaceStatusResponse(BaseModel):
    student_id: UUID
    face_registered: bool
    registered_at: datetime | None = None


class StudentFaceRegisterResponse(BaseModel):
    message: str
    status: StudentFaceStatusResponse


def profile_to_response(profile) -> StudentProfileResponse:
    return StudentProfileResponse(
        student_id=profile.student_id,
        user_id=profile.user_id,
        email=profile.email,
        first_name=profile.first_name,
        last_name=profile.last_name,
        full_name=profile.full_name,
        institution_name=profile.institution_name,
        roll_number=profile.roll_number,
        phone=profile.phone,
        avatar_url=profile.avatar_url,
        department=profile.department,
        semester=profile.semester,
        section=profile.section,
        batch=profile.batch,
        emergency_contact_name=profile.emergency_contact_name,
        emergency_contact_phone=profile.emergency_contact_phone,
        onboarding_completed=profile.onboarding_completed,
        profile_completed=profile.profile_completed,
        face_registered=profile.face_registered,
        face_registered_at=profile.face_registered_at,
        device_registered=profile.device_registered,
    )


def face_status_to_response(status) -> StudentFaceStatusResponse:
    return StudentFaceStatusResponse(
        student_id=status.student_id,
        face_registered=status.face_registered,
        registered_at=status.registered_at,
    )
