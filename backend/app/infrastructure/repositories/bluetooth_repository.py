"""SQLAlchemy repository for Bluetooth attendance eligibility."""

from __future__ import annotations

import math
import secrets
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings
from app.core.utils import as_utc
from app.infrastructure.database.attendance_enums import (
    AttendanceSessionStatus,
    BluetoothSessionStatus,
)
from app.infrastructure.database.models.attendance_session import AttendanceSession
from app.infrastructure.database.models.bluetooth_detection import BluetoothDetection
from app.infrastructure.database.models.bluetooth_session import BluetoothSession
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.teacher import Teacher


class SqlAlchemyBluetoothRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_teacher_by_user_id(self, user_id: UUID) -> Teacher | None:
        return self._session.scalars(
            select(Teacher).options(joinedload(Teacher.user)).where(Teacher.user_id == user_id)
        ).unique().one_or_none()

    def get_student_by_user_id(self, user_id: UUID) -> Student | None:
        return self._session.scalars(
            select(Student)
            .options(joinedload(Student.user), joinedload(Student.registered_devices))
            .where(Student.user_id == user_id)
        ).unique().one_or_none()

    def get_active_attendance_session_for_teacher(self, teacher_id: UUID) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
                joinedload(AttendanceSession.bluetooth_session)
                .joinedload(BluetoothSession.detections)
                .joinedload(BluetoothDetection.student)
                .joinedload(Student.user),
            )
            .where(
                AttendanceSession.teacher_id == teacher_id,
                AttendanceSession.status.in_(
                    [AttendanceSessionStatus.ACTIVE, AttendanceSessionStatus.PAUSED]
                ),
            )
            .order_by(AttendanceSession.created_at.desc())
            .limit(1)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def get_attendance_session_for_teacher(
        self,
        session_id: UUID,
        teacher_id: UUID,
    ) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
                joinedload(AttendanceSession.bluetooth_session)
                .joinedload(BluetoothSession.detections)
                .joinedload(BluetoothDetection.student)
                .joinedload(Student.user),
            )
            .where(
                AttendanceSession.id == session_id,
                AttendanceSession.teacher_id == teacher_id,
            )
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def get_attendance_session_for_student(
        self,
        session_id: UUID,
        student_id: UUID,
    ) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
                joinedload(AttendanceSession.bluetooth_session)
                .joinedload(BluetoothSession.detections)
                .joinedload(BluetoothDetection.student)
                .joinedload(Student.user),
            )
            .join(Enrollment, Enrollment.course_id == AttendanceSession.course_id)
            .where(
                AttendanceSession.id == session_id,
                Enrollment.student_id == student_id,
            )
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def student_is_enrolled(self, student_id: UUID, course_id: UUID) -> bool:
        enrolled = self._session.scalar(
            select(Enrollment.id).where(
                Enrollment.student_id == student_id,
                Enrollment.course_id == course_id,
            )
        )
        return bool(enrolled)

    def start_bluetooth_session(
        self,
        attendance_session: AttendanceSession,
        *,
        beacon_name: str,
        rssi_threshold: int,
        tx_power: int,
        range_meters: int,
        payload_signature: str,
        nonce_ttl_seconds: int,
    ) -> BluetoothSession:
        now = datetime.now(UTC)
        session = attendance_session.bluetooth_session
        if session is None:
            session = BluetoothSession(
                institution_id=attendance_session.institution_id,
                session_id=attendance_session.id,
                status=BluetoothSessionStatus.ACTIVE,
                beacon_name=beacon_name,
                session_uuid=str(uuid4()),
                nonce=secrets.token_hex(16),
                nonce_expires_at=now + timedelta(seconds=nonce_ttl_seconds),
                payload_signature=payload_signature,
                rssi_threshold=rssi_threshold,
                tx_power=tx_power,
                range_meters=range_meters,
                broadcast_started_at=now,
                broadcast_ended_at=None,
                metadata_={},
            )
            self._session.add(session)
            attendance_session.bluetooth_session = session
        else:
            session.status = BluetoothSessionStatus.ACTIVE
            session.beacon_name = beacon_name
            session.session_uuid = str(uuid4())
            session.nonce = secrets.token_hex(16)
            session.nonce_expires_at = now + timedelta(seconds=nonce_ttl_seconds)
            session.payload_signature = payload_signature
            session.rssi_threshold = rssi_threshold
            session.tx_power = tx_power
            session.range_meters = range_meters
            session.broadcast_started_at = now
            session.broadcast_ended_at = None

        self._session.flush()
        return session

    def stop_bluetooth_session(self, bluetooth_session: BluetoothSession) -> BluetoothSession:
        bluetooth_session.status = BluetoothSessionStatus.STOPPED
        bluetooth_session.broadcast_ended_at = datetime.now(UTC)
        self._session.flush()
        return bluetooth_session

    def create_detection(
        self,
        bluetooth_session: BluetoothSession,
        student: Student,
        *,
        device_name: str | None,
        device_identifier: str | None,
        rssi: int,
        tx_power: int | None,
        estimated_distance_meters: float | None,
        matched_beacon: bool,
        eligible: bool,
        reason: str,
        detected_at: datetime,
        payload: dict | None,
    ) -> BluetoothDetection:
        detection = BluetoothDetection(
            bluetooth_session_id=bluetooth_session.id,
            attendance_session_id=bluetooth_session.session_id,
            student_id=student.id,
            device_name=device_name,
            device_identifier=device_identifier,
            rssi=rssi,
            tx_power=tx_power,
            estimated_distance_meters=estimated_distance_meters,
            matched_beacon=matched_beacon,
            eligible=eligible,
            reason=reason,
            detected_at=detected_at,
            payload=payload,
        )
        self._session.add(detection)
        self._session.flush()
        return detection

    def get_latest_detection_for_student(
        self,
        bluetooth_session_id: UUID,
        student_id: UUID,
    ) -> BluetoothDetection | None:
        stmt = (
            select(BluetoothDetection)
            .where(
                BluetoothDetection.bluetooth_session_id == bluetooth_session_id,
                BluetoothDetection.student_id == student_id,
            )
            .order_by(BluetoothDetection.detected_at.desc())
            .limit(1)
        )
        return self._session.scalars(stmt).one_or_none()

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    def serialize_teacher_summary(
        self,
        attendance_session: AttendanceSession,
        settings: Settings,
    ) -> dict:
        bluetooth_session = attendance_session.bluetooth_session
        now = datetime.now(UTC)
        recent_cutoff = now - timedelta(seconds=settings.bluetooth_fresh_detection_seconds)
        detections = (
            bluetooth_session.detections if bluetooth_session is not None else []
        )

        latest_by_student: dict[UUID, BluetoothDetection] = {}
        for detection in detections:
            existing = latest_by_student.get(detection.student_id)
            if existing is None or as_utc(detection.detected_at) > as_utc(existing.detected_at):
                latest_by_student[detection.student_id] = detection

        fresh = [
            detection
            for detection in latest_by_student.values()
            if as_utc(detection.detected_at) >= recent_cutoff
        ]
        connected = [item for item in fresh if item.eligible]
        nearby = [item for item in fresh if item.matched_beacon]

        signal_points = self._build_signal_history(detections[:40] if detections else [])

        return {
            "attendance_session_id": str(attendance_session.id),
            "attendance_session_code": attendance_session.session_code,
            "class_name": attendance_session.course.name if attendance_session.course else "",
            "subject_name": attendance_session.subject.name if attendance_session.subject else "",
            "teacher_name": (
                attendance_session.teacher.user.first_name
                + " "
                + attendance_session.teacher.user.last_name
                if attendance_session.teacher and attendance_session.teacher.user
                else ""
            ),
            "status": (
                bluetooth_session.status.value
                if bluetooth_session is not None
                else BluetoothSessionStatus.IDLE.value
            ),
            "beacon_name": (
                bluetooth_session.beacon_name
                if bluetooth_session is not None
                else self.default_beacon_name(attendance_session.session_code)
            ),
            "service_uuid": settings.bluetooth_service_uuid,
            "session_uuid": bluetooth_session.session_uuid if bluetooth_session else "",
            "rssi_threshold": (
                bluetooth_session.rssi_threshold
                if bluetooth_session is not None
                else settings.bluetooth_rssi_threshold_default
            ),
            "tx_power": (
                bluetooth_session.tx_power
                if bluetooth_session and bluetooth_session.tx_power is not None
                else settings.bluetooth_default_tx_power
            ),
            "range_meters": (
                bluetooth_session.range_meters
                if bluetooth_session and bluetooth_session.range_meters is not None
                else settings.bluetooth_default_range_meters
            ),
            "connected_students": len(connected),
            "nearby_students": len(nearby),
            "expected_students": attendance_session.expected_count,
            "average_rssi": round(sum(item.rssi for item in connected) / len(connected))
            if connected
            else None,
            "broadcast_started_at": (
                bluetooth_session.broadcast_started_at.isoformat()
                if bluetooth_session and bluetooth_session.broadcast_started_at
                else None
            ),
            "events": [
                self.serialize_detection_event(item)
                for item in sorted(detections, key=lambda row: row.detected_at, reverse=True)[:12]
            ],
            "student_devices": [
                self.serialize_student_device(item, bluetooth_session.rssi_threshold)
                for item in sorted(fresh, key=lambda row: row.detected_at, reverse=True)
            ],
            "nearby_devices": [
                self.serialize_nearby_device(item)
                for item in sorted(nearby, key=lambda row: row.detected_at, reverse=True)
            ],
            "signal_history": signal_points,
        }

    def serialize_student_status(
        self,
        attendance_session: AttendanceSession,
        student: Student,
        settings: Settings,
    ) -> dict:
        bluetooth_session = attendance_session.bluetooth_session
        if bluetooth_session is None:
            return {
                "attendance_session_id": str(attendance_session.id),
                "beacon_name": self.default_beacon_name(attendance_session.session_code),
                "service_uuid": settings.bluetooth_service_uuid,
                "session_uuid": "",
                "status": BluetoothSessionStatus.IDLE.value,
                "eligibility_status": "NOT_ELIGIBLE",
                "rssi_threshold": settings.bluetooth_rssi_threshold_default,
                "tx_power": settings.bluetooth_default_tx_power,
                "range_meters": settings.bluetooth_default_range_meters,
                "device_name": None,
                "rssi": None,
                "estimated_distance_meters": None,
                "reason": "Teacher has not started Bluetooth eligibility yet",
                "detected_at": None,
                "bluetooth_verified": False,
                "bluetooth_verified_at": None,
                "signal_strength": None,
                "verification_method": None,
            }

        latest = self.get_latest_detection_for_student(bluetooth_session.id, student.id)
        if latest is None:
            return {
                "attendance_session_id": str(attendance_session.id),
                "beacon_name": bluetooth_session.beacon_name,
                "service_uuid": settings.bluetooth_service_uuid,
                "session_uuid": bluetooth_session.session_uuid,
                "status": bluetooth_session.status.value,
                "eligibility_status": "NOT_ELIGIBLE",
                "rssi_threshold": bluetooth_session.rssi_threshold,
                "tx_power": bluetooth_session.tx_power,
                "range_meters": bluetooth_session.range_meters,
                "device_name": None,
                "rssi": None,
                "estimated_distance_meters": None,
                "reason": "Scanning for teacher beacon",
                "detected_at": None,
                "bluetooth_verified": False,
                "bluetooth_verified_at": None,
                "signal_strength": None,
                "verification_method": None,
            }

        return {
            "attendance_session_id": str(attendance_session.id),
            "beacon_name": bluetooth_session.beacon_name,
            "service_uuid": settings.bluetooth_service_uuid,
            "session_uuid": bluetooth_session.session_uuid,
            "status": bluetooth_session.status.value,
            "eligibility_status": "ELIGIBLE" if latest.eligible else "NOT_ELIGIBLE",
            "rssi_threshold": bluetooth_session.rssi_threshold,
            "tx_power": bluetooth_session.tx_power,
            "range_meters": bluetooth_session.range_meters,
            "device_name": latest.device_name,
            "rssi": latest.rssi,
            "estimated_distance_meters": latest.estimated_distance_meters,
            "reason": latest.reason,
            "detected_at": latest.detected_at.isoformat(),
            "bluetooth_verified": latest.eligible,
            "bluetooth_verified_at": (
                latest.detected_at.isoformat() if latest.eligible else None
            ),
            "signal_strength": latest.rssi,
            "verification_method": "BLUETOOTH" if latest.eligible else None,
        }

    @staticmethod
    def default_beacon_name(session_code: str) -> str:
        return f"AttendAI {session_code}"

    @staticmethod
    def estimate_distance(rssi: int, tx_power: int) -> float:
        exponent = 2.0
        return round(10 ** ((tx_power - rssi) / (10 * exponent)), 2)

    @staticmethod
    def serialize_detection_event(detection: BluetoothDetection) -> dict:
        event_type = "eligible" if detection.eligible else "detected"
        return {
            "id": str(detection.id),
            "type": event_type,
            "device_name": detection.device_name or "Unknown device",
            "student_name": (
                f"{detection.student.user.first_name} {detection.student.user.last_name}"
                if detection.student and detection.student.user
                else "Student"
            ),
            "signal_strength": detection.rssi,
            "timestamp": int(as_utc(detection.detected_at).timestamp() * 1000),
        }

    @staticmethod
    def serialize_student_device(
        detection: BluetoothDetection,
        threshold: int,
    ) -> dict:
        if detection.eligible:
            status = "eligible"
        elif detection.matched_beacon and detection.rssi < threshold:
            status = "out-of-range"
        else:
            status = "nearby"

        name = (
            f"{detection.student.user.first_name} {detection.student.user.last_name}"
            if detection.student and detection.student.user
            else "Student"
        )
        return {
            "id": str(detection.id),
            "student_id": str(detection.student_id),
            "name": name,
            "roll_number": detection.student.roll_number if detection.student else "",
            "photo_url": detection.student.user.avatar_url
            if detection.student and detection.student.user
            else None,
            "device_name": detection.device_name or "Unknown device",
            "status": status,
            "signal_strength": detection.rssi,
            "eligibility_status": "ELIGIBLE" if detection.eligible else "NOT_ELIGIBLE",
            "last_seen_at": int(as_utc(detection.detected_at).timestamp() * 1000),
        }

    @staticmethod
    def serialize_nearby_device(detection: BluetoothDetection) -> dict:
        return {
            "id": str(detection.id),
            "name": detection.device_name or "Unknown device",
            "rssi": detection.rssi,
            "distance": detection.estimated_distance_meters or 0.0,
            "last_ping": int(as_utc(detection.detected_at).timestamp() * 1000),
        }

    @staticmethod
    def _build_signal_history(detections: list[BluetoothDetection]) -> list[dict]:
        buckets: dict[str, list[BluetoothDetection]] = {}
        for detection in detections:
            stamp = as_utc(detection.detected_at).strftime("%H:%M:%S")
            buckets.setdefault(stamp, []).append(detection)

        points: list[dict] = []
        for stamp, rows in sorted(buckets.items())[-20:]:
            rssis = [row.rssi for row in rows]
            points.append(
                {
                    "time": stamp,
                    "avg_signal": round(sum(rssis) / len(rssis)),
                    "peak_signal": max(rssis),
                    "devices": len({row.student_id for row in rows}),
                }
            )
        return points
