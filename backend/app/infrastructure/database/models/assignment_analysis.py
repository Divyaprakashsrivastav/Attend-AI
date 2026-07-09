"""AI analysis result for an assignment submission."""

from __future__ import annotations

import uuid

from sqlalchemy import Boolean, Float, ForeignKey, Integer, JSON, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class AssignmentAnalysis(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "assignment_analyses"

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
    submission_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("assignment_submissions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    ocr_text: Mapped[str] = mapped_column(Text, nullable=False, default="")
    ocr_confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    similarity_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    duplicate_content: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    blank_page_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    missing_page_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    similarity_matches: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    blank_pages: Mapped[list[int]] = mapped_column(JSON, nullable=False, default=list)
    missing_pages: Mapped[list[int]] = mapped_column(JSON, nullable=False, default=list)
    extracted_page_numbers: Mapped[list[int]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )
    analysis_payload: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    ai_report: Mapped[str] = mapped_column(Text, nullable=False, default="")

    submission: Mapped["AssignmentSubmission"] = relationship(back_populates="analysis")
