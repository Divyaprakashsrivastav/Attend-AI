"""Assignment submission ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, JSON, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.assignment_enums import AssignmentSubmissionStatus
from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class AssignmentSubmission(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "assignment_submissions"
    __table_args__ = (
        UniqueConstraint(
            "assignment_id",
            "student_id",
            name="uq_assignment_submissions_assignment_student",
        ),
    )

    institution_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("institutions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    assignment_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("students.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    student_name: Mapped[str] = mapped_column(String(200), nullable=False)
    roll_number: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[AssignmentSubmissionStatus] = mapped_column(
        Enum(
            AssignmentSubmissionStatus,
            name="assignment_submission_status",
            native_enum=False,
        ),
        nullable=False,
        default=AssignmentSubmissionStatus.PROCESSING,
    )
    attempt_count: Mapped[int] = mapped_column(nullable=False, default=1)
    original_filenames: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    stored_files: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    storage_dir: Mapped[str] = mapped_column(String(500), nullable=False)
    submission_notes: Mapped[str | None] = mapped_column(Text)
    page_count: Mapped[int] = mapped_column(nullable=False, default=0)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    assignment: Mapped["Assignment"] = relationship(back_populates="submissions")
    student: Mapped["Student"] = relationship(back_populates="assignment_submissions")
    analysis: Mapped["AssignmentAnalysis | None"] = relationship(
        back_populates="submission",
        uselist=False,
        cascade="all, delete-orphan",
    )
