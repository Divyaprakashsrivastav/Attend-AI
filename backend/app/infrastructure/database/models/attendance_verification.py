"""AI risk verification generated for an attendance submission."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.attendance_enums import ProxyRiskStatus
from app.infrastructure.database.base import Base, UUIDPrimaryKeyMixin


class AttendanceVerification(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "attendance_verifications"

    attendance_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("attendance_records.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)
    confidence: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[ProxyRiskStatus] = mapped_column(
        Enum(ProxyRiskStatus, name="proxy_risk_status", native_enum=False),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    attendance: Mapped["AttendanceRecord"] = relationship(back_populates="verification")
