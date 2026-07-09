"""Bluetooth eligibility session bound to an attendance session."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, JSON, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.attendance_enums import BluetoothSessionStatus
from app.infrastructure.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class BluetoothSession(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "bluetooth_sessions"

    institution_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("institutions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("attendance_sessions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    status: Mapped[BluetoothSessionStatus] = mapped_column(
        Enum(BluetoothSessionStatus, name="bluetooth_session_status", native_enum=False),
        nullable=False,
        default=BluetoothSessionStatus.IDLE,
    )
    beacon_name: Mapped[str] = mapped_column(String(120), nullable=False)
    session_uuid: Mapped[str] = mapped_column(String(64), nullable=False)
    nonce: Mapped[str] = mapped_column(String(64), nullable=False)
    nonce_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    payload_signature: Mapped[str] = mapped_column(String(128), nullable=False)
    rssi_threshold: Mapped[int] = mapped_column(Integer, nullable=False, default=-70)
    tx_power: Mapped[int | None] = mapped_column(Integer)
    range_meters: Mapped[int | None] = mapped_column(Integer)
    broadcast_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    broadcast_ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    metadata_: Mapped[dict] = mapped_column("metadata", JSON, nullable=False, default=dict)

    attendance_session: Mapped["AttendanceSession"] = relationship(
        back_populates="bluetooth_session"
    )
    detections: Mapped[list["BluetoothDetection"]] = relationship(
        back_populates="bluetooth_session",
        cascade="all, delete-orphan",
        order_by="BluetoothDetection.detected_at.desc()",
    )
