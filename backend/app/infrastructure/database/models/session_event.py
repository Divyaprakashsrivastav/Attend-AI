"""Session timeline event ORM model."""

import uuid

from sqlalchemy import Enum, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.attendance_enums import SessionEventType
from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class SessionEvent(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "session_events"

    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("attendance_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_type: Mapped[SessionEventType] = mapped_column(
        Enum(SessionEventType, name="session_event_type", native_enum=False),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    student_name: Mapped[str | None] = mapped_column(String(200))

    session: Mapped["AttendanceSession"] = relationship(back_populates="events")
