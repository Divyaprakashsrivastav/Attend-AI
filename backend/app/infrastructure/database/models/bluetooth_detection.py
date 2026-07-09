"""Persisted Bluetooth scan detections reported by student clients."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class BluetoothDetection(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "bluetooth_detections"

    bluetooth_session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("bluetooth_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    attendance_session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("attendance_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    device_name: Mapped[str | None] = mapped_column(String(120))
    device_identifier: Mapped[str | None] = mapped_column(String(255))
    rssi: Mapped[int] = mapped_column(Integer, nullable=False)
    tx_power: Mapped[int | None] = mapped_column(Integer)
    estimated_distance_meters: Mapped[float | None] = mapped_column(Float)
    matched_beacon: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    eligible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    payload: Mapped[dict | None] = mapped_column(JSON)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    bluetooth_session: Mapped["BluetoothSession"] = relationship(back_populates="detections")
    student: Mapped["Student"] = relationship(back_populates="bluetooth_detections")
