"""Bluetooth attendance eligibility service."""

from __future__ import annotations

import hashlib
import hmac
from datetime import UTC, datetime
from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.core.utils import as_utc
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.attendance_enums import (
    AttendanceSessionStatus,
    BluetoothSessionStatus,
)
from app.infrastructure.repositories.bluetooth_repository import SqlAlchemyBluetoothRepository


class BluetoothAttendanceService:
    def __init__(
        self,
        repository: SqlAlchemyBluetoothRepository,
        settings: Settings,
    ) -> None:
        self._repo = repository
        self._settings = settings

    def get_teacher_status(self, current_user: AuthUser, session_id: UUID | None = None) -> dict:
        teacher = self._require_teacher(current_user)
        attendance_session = (
            self._repo.get_attendance_session_for_teacher(session_id, teacher.id)
            if session_id is not None
            else self._repo.get_active_attendance_session_for_teacher(teacher.id)
        )
        if not attendance_session:
            raise NotFoundError("No active attendance session found")
        return self._repo.serialize_teacher_summary(attendance_session, self._settings)

    def start_session(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID,
        beacon_name: str | None,
        rssi_threshold: int | None,
        tx_power: int | None,
        range_meters: int | None,
    ) -> dict:
        teacher = self._require_teacher(current_user)
        attendance_session = self._repo.get_attendance_session_for_teacher(session_id, teacher.id)
        if not attendance_session:
            raise NotFoundError("Attendance session not found")
        if attendance_session.status != AttendanceSessionStatus.ACTIVE:
            raise ValidationError("Bluetooth eligibility requires an active attendance session")

        name = (beacon_name or "").strip() or self._repo.default_beacon_name(
            attendance_session.session_code
        )
        threshold = rssi_threshold or self._settings.bluetooth_rssi_threshold_default
        power = tx_power if tx_power is not None else self._settings.bluetooth_default_tx_power
        distance = (
            range_meters
            if range_meters is not None
            else self._settings.bluetooth_default_range_meters
        )

        payload_signature = self._sign_payload(
            session_id=attendance_session.id,
            beacon_name=name,
            rssi_threshold=threshold,
        )
        try:
            self._repo.start_bluetooth_session(
                attendance_session,
                beacon_name=name,
                rssi_threshold=threshold,
                tx_power=power,
                range_meters=distance,
                payload_signature=payload_signature,
                nonce_ttl_seconds=self._settings.bluetooth_nonce_ttl_seconds,
            )
            self._repo.commit()
        except Exception:
            self._repo.rollback()
            raise

        return self._repo.serialize_teacher_summary(attendance_session, self._settings)

    def stop_session(self, current_user: AuthUser, *, session_id: UUID) -> dict:
        teacher = self._require_teacher(current_user)
        attendance_session = self._repo.get_attendance_session_for_teacher(session_id, teacher.id)
        if not attendance_session or attendance_session.bluetooth_session is None:
            raise NotFoundError("Bluetooth session not found")
        try:
            self._repo.stop_bluetooth_session(attendance_session.bluetooth_session)
            self._repo.commit()
        except Exception:
            self._repo.rollback()
            raise
        return self._repo.serialize_teacher_summary(attendance_session, self._settings)

    def report_detection(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID,
        device_name: str | None,
        device_identifier: str | None,
        rssi: int,
        tx_power: int | None,
        estimated_distance_meters: float | None,
        detected_at: datetime | None,
        payload: dict | None,
    ) -> dict:
        student = self._require_student(current_user)
        attendance_session = self._repo.get_attendance_session_for_student(session_id, student.id)
        if not attendance_session:
            raise NotFoundError("Attendance session not found")
        bluetooth_session = attendance_session.bluetooth_session
        if not bluetooth_session or bluetooth_session.status != BluetoothSessionStatus.ACTIVE:
            raise ValidationError("Bluetooth eligibility is not active for this session")
        if attendance_session.status != AttendanceSessionStatus.ACTIVE:
            raise ValidationError("Attendance session is not active")
        if not self._repo.student_is_enrolled(student.id, attendance_session.course_id):
            raise ForbiddenError("Student is not enrolled in this class")

        matched_beacon = self._matches_teacher_signal(
            device_name=device_name,
            payload=payload,
            beacon_name=bluetooth_session.beacon_name,
        )
        effective_tx_power = (
            tx_power
            if tx_power is not None
            else (
                bluetooth_session.tx_power
                if bluetooth_session.tx_power is not None
                else self._settings.bluetooth_default_tx_power
            )
        )
        distance = (
            estimated_distance_meters
            if estimated_distance_meters is not None
            else self._repo.estimate_distance(rssi, effective_tx_power)
        )

        eligible = (
            matched_beacon
            and rssi >= bluetooth_session.rssi_threshold
            and attendance_session.status == AttendanceSessionStatus.ACTIVE
        )
        reason = self._eligibility_reason(
            bluetooth_session=bluetooth_session,
            matched_beacon=matched_beacon,
            rssi=rssi,
        )
        occurred_at = as_utc(detected_at) if detected_at else datetime.now(UTC)

        try:
            self._repo.create_detection(
                bluetooth_session,
                student,
                device_name=device_name,
                device_identifier=device_identifier,
                rssi=rssi,
                tx_power=effective_tx_power,
                estimated_distance_meters=distance,
                matched_beacon=matched_beacon,
                eligible=eligible,
                reason=reason,
                detected_at=occurred_at,
                payload=payload,
            )
            self._repo.commit()
        except Exception:
            self._repo.rollback()
            raise

        return self._repo.serialize_student_status(attendance_session, student, self._settings)

    def get_student_status(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID,
    ) -> dict:
        student = self._require_student(current_user)
        attendance_session = self._repo.get_attendance_session_for_student(session_id, student.id)
        if not attendance_session:
            raise NotFoundError("Attendance session not found")
        return self._repo.serialize_student_status(attendance_session, student, self._settings)

    def _require_teacher(self, current_user: AuthUser):
        if "teacher" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Teacher access required")
        teacher = self._repo.get_teacher_by_user_id(current_user.id)
        if not teacher:
            raise NotFoundError("Teacher profile not found")
        return teacher

    def _require_student(self, current_user: AuthUser):
        if "student" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Student access required")
        student = self._repo.get_student_by_user_id(current_user.id)
        if not student:
            raise NotFoundError("Student profile not found")
        return student

    def _sign_payload(
        self,
        *,
        session_id: UUID,
        beacon_name: str,
        rssi_threshold: int,
    ) -> str:
        message = f"{session_id}:{beacon_name}:{rssi_threshold}".encode("utf-8")
        return hmac.new(
            self._settings.jwt_secret_key.encode("utf-8"),
            message,
            hashlib.sha256,
        ).hexdigest()

    @staticmethod
    def _matches_beacon(device_name: str | None, beacon_name: str) -> bool:
        if not device_name:
            return False
        return device_name.strip().lower() == beacon_name.strip().lower()

    def _matches_teacher_signal(
        self,
        *,
        device_name: str | None,
        payload: dict | None,
        beacon_name: str,
    ) -> bool:
        if payload and payload.get("matched_service_uuid") is True:
            reported = str(payload.get("service_uuid", "")).strip().lower()
            expected = self._settings.bluetooth_service_uuid.strip().lower()
            if reported and reported == expected:
                return True
        return self._matches_beacon(device_name, beacon_name)

    @staticmethod
    def _eligibility_reason(
        *,
        bluetooth_session,
        matched_beacon: bool,
        rssi: int,
    ) -> str:
        if not matched_beacon:
            return "Teacher Bluetooth beacon not found. Move closer and try again."
        if rssi < bluetooth_session.rssi_threshold:
            return "Teacher beacon detected but signal is below threshold"
        return "Teacher beacon detected within the configured signal threshold"
