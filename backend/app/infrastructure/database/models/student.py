"""Student profile ORM model."""

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Student(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "students"
    __table_args__ = (
        UniqueConstraint("institution_id", "roll_number", name="uq_students_institution_roll"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    institution_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("institutions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    department_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True))
    department: Mapped[str | None] = mapped_column(String(100))
    roll_number: Mapped[str] = mapped_column(String(50), nullable=False)
    semester: Mapped[int | None] = mapped_column(Integer)
    section: Mapped[str | None] = mapped_column(String(10))
    batch: Mapped[str | None] = mapped_column(String(50))
    enrollment_date: Mapped[date | None] = mapped_column(Date)
    emergency_contact_name: Mapped[str | None] = mapped_column(String(100))
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(50))
    onboarding_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    profile_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    face_registered: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    face_registered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    face_embedding: Mapped[dict | None] = mapped_column(JSON)
    metadata_: Mapped[dict] = mapped_column("metadata", JSON, nullable=False, default=dict)

    user: Mapped["User"] = relationship(back_populates="student")
    registered_devices: Mapped[list["RegisteredDevice"]] = relationship(
        back_populates="student",
        cascade="all, delete-orphan",
    )
    enrollments: Mapped[list["Enrollment"]] = relationship(back_populates="student")
    attendance_records: Mapped[list["AttendanceRecord"]] = relationship(
        back_populates="student",
    )
    assignment_submissions: Mapped[list["AssignmentSubmission"]] = relationship(
        back_populates="student",
        cascade="all, delete-orphan",
    )
    bluetooth_detections: Mapped[list["BluetoothDetection"]] = relationship(
        back_populates="student",
        cascade="all, delete-orphan",
    )
