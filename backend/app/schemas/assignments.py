"""Assignment module API schemas."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class AssignmentCreateRequest(BaseModel):
    course_id: UUID
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    instructions: str | None = None
    due_at: datetime | None = None
    status: str = Field(default="PUBLISHED")
    similarity_threshold: float = Field(default=0.9, ge=0, le=1)
    max_points: int | None = Field(default=None, ge=0)


class AssignmentUpdateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    instructions: str | None = None
    due_at: datetime | None = None
    status: str = Field(default="PUBLISHED")
    similarity_threshold: float = Field(default=0.9, ge=0, le=1)
    max_points: int | None = Field(default=None, ge=0)


class AssignmentAnalysisResponse(BaseModel):
    ocr_text: str
    ocr_confidence: float
    similarity_score: float
    duplicate_content: bool
    blank_page_count: int
    missing_page_count: int
    confidence: float
    similarity_matches: list[dict] = Field(default_factory=list)
    blank_pages: list[int] = Field(default_factory=list)
    missing_pages: list[int] = Field(default_factory=list)
    extracted_page_numbers: list[int] = Field(default_factory=list)
    ai_report: str


class AssignmentSubmissionResponse(BaseModel):
    id: UUID
    assignment_id: UUID
    student_id: UUID
    student_name: str
    roll_number: str
    status: str
    attempt_count: int
    original_filenames: list[str] = Field(default_factory=list)
    submitted_at: datetime
    page_count: int
    content_hash: str
    submission_notes: str | None = None
    analysis: AssignmentAnalysisResponse | None = None


class AssignmentTeacherItemResponse(BaseModel):
    id: UUID
    course_id: UUID
    class_name: str
    class_code: str
    title: str
    description: str | None = None
    instructions: str | None = None
    due_at: datetime | None = None
    status: str
    similarity_threshold: float
    max_points: int | None = None
    total_submissions: int
    analyzed_submissions: int
    flagged_submissions: int
    created_at: datetime


class AssignmentTeacherListResponse(BaseModel):
    items: list[AssignmentTeacherItemResponse]


class AssignmentSubmissionListResponse(BaseModel):
    assignment: AssignmentTeacherItemResponse
    submissions: list[AssignmentSubmissionResponse]


class StudentAssignmentItemResponse(BaseModel):
    id: UUID
    course_id: UUID
    class_name: str
    class_code: str
    title: str
    description: str | None = None
    instructions: str | None = None
    due_at: datetime | None = None
    status: str
    similarity_threshold: float
    max_points: int | None = None
    teacher_name: str
    submission: AssignmentSubmissionResponse | None = None
    can_resubmit: bool
    is_overdue: bool


class StudentAssignmentListResponse(BaseModel):
    items: list[StudentAssignmentItemResponse]


class AssignmentSubmitResponse(BaseModel):
    submission: AssignmentSubmissionResponse

