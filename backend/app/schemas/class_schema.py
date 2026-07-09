"""Class (course) API schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class ScheduleSlotSchema(BaseModel):
    id: str
    day: str
    startTime: str
    endTime: str
    subjectId: str


class ClassFormPayload(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    code: str = Field(min_length=1, max_length=50)
    description: str = ""
    department: str = ""
    semester: int = Field(default=1, ge=1, le=12)
    section: str = Field(default="A", max_length=10)
    academicYear: str = Field(default="2025-26", max_length=20)
    status: str = Field(default="active", max_length=20)
    color: str = Field(default="violet", max_length=20)


class ClassResponse(BaseModel):
    id: str
    name: str
    code: str
    description: str
    department: str
    semester: int
    section: str
    academicYear: str
    studentIds: list[str]
    subjectIds: list[str]
    classroomId: str | None
    schedule: list[ScheduleSlotSchema]
    status: str
    color: str


class ClassListResponse(BaseModel):
    items: list[ClassResponse]


class SubjectResponse(BaseModel):
    id: str
    code: str
    name: str
    credits: int = 0


class SubjectListResponse(BaseModel):
    items: list[SubjectResponse]


class EnrollmentStudentResponse(BaseModel):
    id: str
    userId: str
    name: str
    email: str
    avatarUrl: str | None = None
    rollNumber: str
    department: str | None = None
    semester: int | None = None
    section: str | None = None
    faceRegistered: bool
    deviceRegistered: bool
    joinedAt: datetime | None = None


class EnrollmentStudentListResponse(BaseModel):
    items: list[EnrollmentStudentResponse]


class AssignStudentsRequest(BaseModel):
    studentIds: list[str]


class AssignSubjectsRequest(BaseModel):
    subjectIds: list[str]


class AssignScheduleRequest(BaseModel):
    schedule: list[ScheduleSlotSchema]


class AssignClassroomRequest(BaseModel):
    classroomId: str | None = None
