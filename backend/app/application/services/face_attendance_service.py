"""Face verification and attendance marking workflow."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from uuid import UUID

from app.application.risk.proxy_risk_engine import ProxyRiskEngine
from app.application.services.face_verification_service import (
    FaceVerificationInput,
    FaceVerificationService,
)
from app.core.config import Settings
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.utils import as_utc
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.attendance_enums import (
    AttendanceSessionStatus,
    VerificationMethod,
)
from app.infrastructure.realtime.session_runtime import session_runtime
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.infrastructure.repositories.bluetooth_repository import SqlAlchemyBluetoothRepository


class FaceAttendanceService:
    TOKEN_TTL_SECONDS = 120

    def __init__(
        self,
        attendance_repo: SqlAlchemyAttendanceRepository,
        bluetooth_repo: SqlAlchemyBluetoothRepository,
        settings: Settings,
        *,
        face_verification_service: FaceVerificationService | None = None,
        risk_engine: ProxyRiskEngine | None = None,
    ) -> None:
        self._attendance_repo = attendance_repo
        self._bluetooth_repo = bluetooth_repo
        self._settings = settings
        self._face_verification = face_verification_service or FaceVerificationService()
        self._risk_engine = risk_engine or ProxyRiskEngine()

    def verify_face(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID,
        provider: str,
        face_count: int,
        detection_confidence: float | None,
        brightness_score: float | None,
        face_area_ratio: float | None,
        frame_width: int | None,
        frame_height: int | None,
        captured_at: datetime | None,
        bounding_box: dict | None,
        image_data_url: str | None,
    ) -> dict:
        student = self._require_student(current_user)
        registered_template = self._require_registered_face(student)
        session = self._get_student_session(session_id, student.id)
        self._ensure_session_markable(session)
        self._ensure_not_already_marked(session.id, student.id)
        self._require_bluetooth_verified(session_id=session.id, student_id=student.id)

        result = self._face_verification.verify(
            FaceVerificationInput(
                provider=provider,
                face_count=face_count,
                detection_confidence=detection_confidence,
                brightness_score=brightness_score,
                face_area_ratio=face_area_ratio,
                frame_width=frame_width,
                frame_height=frame_height,
                captured_at=captured_at,
                bounding_box=bounding_box,
                image_data_url=image_data_url,
                registered_face_template=registered_template,
            )
        )

        token = None
        expires_at = None
        if result.verified:
            expires_at = datetime.now(UTC) + timedelta(seconds=self.TOKEN_TTL_SECONDS)
            token = self._create_verification_token(
                session_id=session.id,
                student_id=student.id,
                provider=result.provider,
                expires_at=expires_at,
            )

        return {
            "session_id": str(session.id),
            "session_code": session.session_code,
            "verified": result.verified,
            "status": result.status,
            "message": result.message,
            "provider": result.provider,
            "bluetooth_verified": True,
            "verification_token": token,
            "verification_expires_at": expires_at,
            "face_count": result.face_count,
            "detection_confidence": result.detection_confidence,
            "brightness_score": result.brightness_score,
            "face_area_ratio": result.face_area_ratio,
            "similarity_score": result.metadata.get("similarity_score"),
            "similarity_threshold": result.metadata.get("similarity_threshold"),
        }

    def mark_attendance(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID,
        verification_token: str,
        provider: str,
        face_count: int,
        detection_confidence: float | None,
        brightness_score: float | None,
        face_area_ratio: float | None,
        frame_width: int | None,
        frame_height: int | None,
        captured_at: datetime | None,
        bounding_box: dict | None,
        image_data_url: str | None,
        device_fingerprint: str | None,
        browser: str | None,
        operating_system: str | None,
        user_agent: str | None,
        ip_address: str | None,
        gps_latitude: float | None,
        gps_longitude: float | None,
    ) -> dict:
        student = self._require_student(current_user)
        registered_template = self._require_registered_face(student)
        session = self._get_student_session(session_id, student.id)
        self._ensure_session_markable(session)
        bluetooth_detection = self._require_bluetooth_verified(
            session_id=session.id,
            student_id=student.id,
        )
        self._ensure_not_already_marked(session.id, student.id)
        self._validate_verification_token(
            verification_token,
            session_id=session.id,
            student_id=student.id,
            provider=provider,
        )

        result = self._face_verification.verify(
            FaceVerificationInput(
                provider=provider,
                face_count=face_count,
                detection_confidence=detection_confidence,
                brightness_score=brightness_score,
                face_area_ratio=face_area_ratio,
                frame_width=frame_width,
                frame_height=frame_height,
                captured_at=captured_at,
                bounding_box=bounding_box,
                image_data_url=image_data_url,
                registered_face_template=registered_template,
            )
        )
        if not result.verified:
            raise ValidationError(result.message)

        verified_at = result.captured_at
        verification_payload = {
            "source": "face_verification_mark",
            "verification_chain": {
                "bluetooth": True,
                "face": True,
            },
            "bluetooth": {
                "verified": True,
                "verified_at": bluetooth_detection.detected_at.isoformat(),
                "device_name": bluetooth_detection.device_name,
                "signal_strength": bluetooth_detection.rssi,
                "reason": bluetooth_detection.reason,
            },
            "face": {
                "provider": result.provider,
                "status": result.status,
                "message": result.message,
                "face_count": result.face_count,
                "detection_confidence": result.detection_confidence,
                "brightness_score": result.brightness_score,
                "face_area_ratio": result.face_area_ratio,
                "captured_at": verified_at.isoformat(),
                **result.metadata,
            },
        }

        try:
            record = self._attendance_repo.mark_student_present_with_verification(
                student,
                session.id,
                verification_method=VerificationMethod.BLUETOOTH_FACE,
                verified_at=verified_at,
                joined_at=verified_at,
                verification_payload=verification_payload,
            )
            self._evaluate_risk_assessment(
                record,
                device_fingerprint=device_fingerprint,
                browser=browser,
                operating_system=operating_system,
                user_agent=user_agent,
                ip_address=ip_address,
                gps_latitude=gps_latitude,
                gps_longitude=gps_longitude,
            )
            self._attendance_repo.commit()
        except ValueError as exc:
            self._attendance_repo.rollback()
            message = str(exc)
            if "Already joined" in message:
                raise ConflictError("Attendance already submitted") from exc
            raise ValidationError(message) from exc
        except Exception:
            self._attendance_repo.rollback()
            raise

        session_runtime.notify_update(session.id)

        teacher_user = session.teacher.user if session.teacher else None
        student_user = student.user
        return {
            "attendance_id": str(record.id),
            "session_id": str(session.id),
            "session_code": session.session_code,
            "student_id": str(student.id),
            "student_name": (
                f"{student_user.first_name} {student_user.last_name}"
                if student_user
                else record.student_name
            ),
            "teacher_id": str(session.teacher_id),
            "teacher_name": (
                f"{teacher_user.first_name} {teacher_user.last_name}"
                if teacher_user
                else ""
            ),
            "class_id": str(session.course_id),
            "class_name": session.course.name if session.course else "",
            "subject_name": session.subject.name if session.subject else "",
            "status": record.status.value,
            "marked_at": verified_at,
            "verification_method": VerificationMethod.BLUETOOTH_FACE.value,
            "bluetooth_verified": True,
            "face_verified": True,
            "date": as_utc(verified_at).strftime("%Y-%m-%d"),
            "time": as_utc(verified_at).strftime("%H:%M:%S"),
        }

    def _get_student_session(self, session_id: UUID, student_id: UUID):
        session = self._bluetooth_repo.get_attendance_session_for_student(
            session_id,
            student_id,
        )
        if not session:
            raise NotFoundError("Attendance session not found")
        return session

    def _ensure_session_markable(self, session) -> None:
        if session.status != AttendanceSessionStatus.ACTIVE:
            raise ValidationError("Session expired")
        if session.expires_at and as_utc(session.expires_at) <= datetime.now(UTC):
            raise ValidationError("Session expired")

    def _require_bluetooth_verified(self, *, session_id: UUID, student_id: UUID):
        session = self._bluetooth_repo.get_attendance_session_for_student(
            session_id,
            student_id,
        )
        if not session or not session.bluetooth_session:
            raise ValidationError("Bluetooth verification required")

        latest = self._bluetooth_repo.get_latest_detection_for_student(
            session.bluetooth_session.id,
            student_id,
        )
        if latest is None or not latest.eligible:
            raise ValidationError("Bluetooth verification required")
        return latest

    def _ensure_not_already_marked(self, session_id: UUID, student_id: UUID) -> None:
        existing = self._attendance_repo.get_student_record(session_id, student_id)
        if existing is not None:
            raise ConflictError("Attendance already submitted")

    def _require_student(self, current_user: AuthUser):
        if "student" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Student access required")
        student = self._attendance_repo.get_student_by_user_id(current_user.id)
        if not student:
            raise NotFoundError("Student profile not found")
        return student

    def _require_registered_face(self, student) -> dict:
        if not student.face_registered or not student.face_embedding:
            raise ValidationError("Face registration required before verification")
        if not isinstance(student.face_embedding, dict):
            raise ValidationError("Stored face registration is invalid. Please register again.")
        return student.face_embedding

    def _evaluate_risk_assessment(
        self,
        record,
        *,
        device_fingerprint: str | None,
        browser: str | None,
        operating_system: str | None,
        user_agent: str | None,
        ip_address: str | None,
        gps_latitude: float | None,
        gps_longitude: float | None,
    ) -> None:
        context = self._attendance_repo.build_proxy_risk_context(
            record,
            device_fingerprint=device_fingerprint,
            browser=browser,
            operating_system=operating_system,
            user_agent=user_agent,
            ip_address=ip_address,
            gps_latitude=gps_latitude,
            gps_longitude=gps_longitude,
        )
        assessment = self._risk_engine.evaluate(context)
        self._attendance_repo.upsert_attendance_verification(record, assessment)

    def _create_verification_token(
        self,
        *,
        session_id: UUID,
        student_id: UUID,
        provider: str,
        expires_at: datetime,
    ) -> str:
        payload = json.dumps(
            {
                "session_id": str(session_id),
                "student_id": str(student_id),
                "provider": provider.upper(),
                "exp": int(expires_at.timestamp()),
            },
            separators=(",", ":"),
            sort_keys=True,
        )
        encoded = base64.urlsafe_b64encode(payload.encode("utf-8")).decode("utf-8").rstrip("=")
        signature = hmac.new(
            self._settings.jwt_secret_key.encode("utf-8"),
            payload.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return f"{encoded}.{signature}"

    def _validate_verification_token(
        self,
        token: str,
        *,
        session_id: UUID,
        student_id: UUID,
        provider: str,
    ) -> None:
        try:
            encoded, signature = token.split(".", 1)
        except ValueError as exc:
            raise ValidationError("Invalid face verification token") from exc

        padded = encoded + "=" * (-len(encoded) % 4)
        try:
            payload_json = base64.urlsafe_b64decode(padded.encode("utf-8")).decode("utf-8")
            expected_signature = hmac.new(
                self._settings.jwt_secret_key.encode("utf-8"),
                payload_json.encode("utf-8"),
                hashlib.sha256,
            ).hexdigest()
            if not hmac.compare_digest(signature, expected_signature):
                raise ValidationError("Invalid face verification token")
            payload = json.loads(payload_json)
        except (ValueError, json.JSONDecodeError) as exc:
            raise ValidationError("Invalid face verification token") from exc

        if payload.get("session_id") != str(session_id):
            raise ValidationError("Face verification token does not match this session")
        if payload.get("student_id") != str(student_id):
            raise ValidationError("Face verification token does not match this student")
        if payload.get("provider") != provider.upper():
            raise ValidationError("Face verification token provider mismatch")
        exp = payload.get("exp")
        if not isinstance(exp, int) or exp <= int(datetime.now(UTC).timestamp()):
            raise ValidationError("Face verification token expired")
