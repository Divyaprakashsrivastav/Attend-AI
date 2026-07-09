"""Attendance session service."""

import hashlib
import hmac
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from uuid import UUID

from app.application.services.notification_service import NotificationService
from app.application.risk.proxy_risk_engine import ProxyRiskEngine
from app.core.config import Settings
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.logging import get_logger
from app.core.utils import as_utc
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.attendance_enums import (
    AttendanceRecordStatus,
    AttendanceSessionStatus,
    BluetoothSessionStatus,
    VerificationMethod,
)
from app.infrastructure.database.notification_enums import NotificationType
from app.infrastructure.realtime.notification_runtime import notification_runtime
from app.infrastructure.realtime.session_runtime import session_runtime
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.infrastructure.repositories.bluetooth_repository import SqlAlchemyBluetoothRepository

logger = get_logger(__name__)


class AttendanceService:
    def __init__(
        self,
        repository: SqlAlchemyAttendanceRepository,
        risk_engine: ProxyRiskEngine | None = None,
        notification_service: NotificationService | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._repo = repository
        self._risk_engine = risk_engine or ProxyRiskEngine()
        self._notification_service = notification_service
        self._settings = settings

    def get_catalog(self, current_user: AuthUser) -> dict:
        teacher = self._require_teacher(current_user)
        self._repo.ensure_teacher_catalog(teacher)
        self._repo.commit()

        courses = self._repo.list_teacher_courses(teacher.id)
        subjects = self._repo.list_institution_subjects(teacher.institution_id)

        return {
            "courses": [
                {
                    "id": str(c.id),
                    "code": c.code,
                    "name": c.name,
                    "section": c.section,
                    "subject_id": str(c.subject_id),
                    "subject_name": c.subject.name if c.subject else "",
                }
                for c in courses
            ],
            "subjects": [
                {"id": str(s.id), "code": s.code, "name": s.name} for s in subjects
            ],
        }

    def start_session(
        self,
        current_user: AuthUser,
        *,
        course_id: UUID,
        subject_id: UUID,
        duration_minutes: int,
        verification_method: str,
    ):
        teacher = self._require_teacher(current_user)
        if duration_minutes < 5 or duration_minutes > 240:
            raise ValidationError("Duration must be between 5 and 240 minutes")

        try:
            method = VerificationMethod(verification_method.upper())
        except ValueError as exc:
            raise ValidationError("Invalid verification method") from exc

        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        subject = self._repo.get_subject(subject_id, teacher.institution_id)
        if not subject:
            raise NotFoundError("Subject not found")

        try:
            session = self._repo.start_session(
                teacher=teacher,
                course=course,
                subject=subject,
                verification_method=method,
                duration_minutes=duration_minutes,
            )
            self._auto_start_bluetooth_if_needed(session)
            notification_events: list[tuple[UUID, dict]] = []
            if self._notification_service is not None:
                _, notification_events = self._notification_service.queue_course_notifications(
                    teacher_id=teacher.id,
                    course_id=course.id,
                    title="Attendance Started",
                    message=f"Attendance for {subject.name} has started. Click to join.",
                    notification_type=NotificationType.ATTENDANCE,
                )
            self._repo.commit()
        except ValueError as exc:
            self._repo.rollback()
            raise ConflictError(str(exc)) from exc

        session_runtime.start(session.id)
        if self._notification_service is not None and notification_events:
            notification_runtime.publish_many(notification_events)
        return session

    def end_session(self, current_user: AuthUser, session_id: UUID):
        teacher = self._require_teacher(current_user)
        try:
            session = self._repo.end_session(session_id, teacher.id)
            self._repo.commit()
        except ValueError as exc:
            self._repo.rollback()
            raise ValidationError(str(exc)) from exc
        session_runtime.stop(session_id)
        return session

    def pause_session(self, current_user: AuthUser, session_id: UUID):
        teacher = self._require_teacher(current_user)
        try:
            session = self._repo.pause_session(session_id, teacher.id)
            self._repo.commit()
        except ValueError as exc:
            self._repo.rollback()
            raise ValidationError(str(exc)) from exc
        return session

    def resume_session(self, current_user: AuthUser, session_id: UUID):
        teacher = self._require_teacher(current_user)
        try:
            session = self._repo.resume_session(session_id, teacher.id)
            self._repo.commit()
        except ValueError as exc:
            self._repo.rollback()
            raise ValidationError(str(exc)) from exc
        return session

    def get_active_session(self, current_user: AuthUser):
        teacher = self._require_teacher(current_user)
        return self._repo.get_active_session_for_teacher(teacher.id)

    def get_session(self, current_user: AuthUser, session_id: UUID):
        teacher = self._require_teacher(current_user)
        session = self._repo.get_session_by_id(session_id)
        if not session or session.teacher_id != teacher.id:
            raise NotFoundError("Session not found")
        return session

    @staticmethod
    def _resolve_session_status(status) -> AttendanceSessionStatus | None:
        if isinstance(status, AttendanceSessionStatus):
            return status
        try:
            return AttendanceSessionStatus(str(status).upper().strip())
        except ValueError:
            return None

    def _is_scannable_session(self, session) -> tuple[bool, str]:
        """Return whether a session may be opened from a QR code and a rejection reason."""
        status = self._resolve_session_status(session.status)
        now = datetime.now(UTC)

        if session.ended_at is not None:
            return False, "manually ended"
        if status != AttendanceSessionStatus.ACTIVE:
            return False, f"status={status.value if status else session.status}"
        if session.expires_at is not None and now >= as_utc(session.expires_at):
            return False, f"expires_at={session.expires_at.isoformat()}"
        return True, ""

    def get_scannable_session(self, session_code: str):
        code = session_code.strip()
        session = self._repo.get_session_by_code(code)
        logger.info(
            "Attendance session lookup session_code=%s found=%s db_status=%s "
            "expires_at=%s ended_at=%s course_id=%s",
            code,
            session is not None,
            (
                getattr(session.status, "value", session.status)
                if session is not None
                else None
            ),
            session.expires_at if session is not None else None,
            session.ended_at if session is not None else None,
            session.course_id if session is not None else None,
        )
        if not session:
            raise NotFoundError("Session not found.")

        is_valid, reason = self._is_scannable_session(session)
        if not is_valid:
            logger.info(
                "Attendance session validation failed session_code=%s reason=%s",
                session.session_code,
                reason,
            )
            if reason == "manually ended":
                raise ValidationError("This attendance session has ended.")
            if reason.startswith("expires_at"):
                raise ValidationError("This attendance session has expired.")
            raise ValidationError("This attendance session has ended.")
        logger.info(
            "Attendance session validation succeeded session_code=%s course_id=%s",
            session.session_code,
            session.course_id,
        )
        return session

    def get_session_for_viewer(self, current_user: AuthUser, session_id: UUID):
        """Allow teachers (owners) and enrolled students to view a session."""
        session = self._repo.get_session_by_id(session_id)
        if not session:
            raise NotFoundError("Session not found")

        if "teacher" in current_user.roles or "admin" in current_user.roles:
            teacher = self._repo.get_teacher_by_user_id(current_user.id)
            if teacher and session.teacher_id == teacher.id:
                return session

        if "student" in current_user.roles:
            student = self._repo.get_student_by_user_id(current_user.id)
            if student and self._repo.student_can_view_session(student, session_id):
                return session

        raise ForbiddenError("You do not have access to this session")

    def join_session(
        self,
        current_user: AuthUser,
        session_id: UUID,
        *,
        device_fingerprint: str | None = None,
        browser: str | None = None,
        operating_system: str | None = None,
        user_agent: str | None = None,
        ip_address: str | None = None,
        gps_latitude: float | None = None,
        gps_longitude: float | None = None,
    ):
        student = self._require_student(current_user)
        try:
            record = self._repo.student_join_session(student, session_id)
            loaded = self._repo.get_attendance_record_by_id(record.id)
            if not loaded:
                raise ValueError("Attendance record not found")
            self._evaluate_risk_assessment(
                loaded,
                device_fingerprint=device_fingerprint,
                browser=browser,
                operating_system=operating_system,
                user_agent=user_agent,
                ip_address=ip_address,
                gps_latitude=gps_latitude,
                gps_longitude=gps_longitude,
            )
            self._repo.commit()
        except ValueError as exc:
            self._repo.rollback()
            message = str(exc)
            if "Already joined" in message:
                raise ConflictError(message) from exc
            raise ValidationError(message) from exc

        session_runtime.notify_update(session_id)
        return self._repo.get_session_by_id(session_id), loaded

    def verify_attendance(
        self,
        current_user: AuthUser,
        attendance_id: UUID,
        *,
        device_fingerprint: str | None = None,
        browser: str | None = None,
        operating_system: str | None = None,
        user_agent: str | None = None,
        ip_address: str | None = None,
        gps_latitude: float | None = None,
        gps_longitude: float | None = None,
    ) -> dict:
        record = self._repo.get_attendance_record_by_id(attendance_id)
        if not record:
            raise NotFoundError("Attendance record not found")
        self._authorize_record_access(current_user, record)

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
        self._repo.commit()
        return self._repo.serialize_risk_item(record)

    def get_risk(
        self,
        current_user: AuthUser,
        *,
        session_id: UUID | None = None,
        attendance_id: UUID | None = None,
    ) -> dict:
        if attendance_id is not None:
            record = self._repo.get_attendance_record_by_id(attendance_id)
            if not record:
                raise NotFoundError("Attendance record not found")
            self._authorize_record_access(current_user, record)
            return self._repo.build_risk_summary(attendance_id=attendance_id)

        if session_id is None:
            raise ValidationError("session_id or attendance_id is required")

        session = self._repo.get_session_by_id(session_id)
        if not session:
            raise NotFoundError("Session not found")

        if "admin" in current_user.roles:
            return self._repo.build_risk_summary(session_id=session_id)

        if "teacher" in current_user.roles:
            teacher = self._repo.get_teacher_by_user_id(current_user.id)
            if not teacher or session.teacher_id != teacher.id:
                raise ForbiddenError("You do not have access to this session")
        else:
            raise ForbiddenError("Teacher access required")

        return self._repo.build_risk_summary(session_id=session_id)

    def get_student_active(self, current_user: AuthUser) -> dict | None:
        student = self._require_student(current_user)
        session = self._repo.get_student_active_session(student)
        if not session:
            return None
        return self._repo.serialize_joinable_session(session, student.id)

    def get_student_status(self, current_user: AuthUser, session_id: UUID) -> dict:
        student = self._require_student(current_user)
        session = self._repo.get_session_by_id(session_id)
        if not session:
            raise NotFoundError("Session not found")
        if not self._repo.student_can_view_session(student, session_id):
            raise ForbiddenError("You do not have access to this session")
        return self._repo.serialize_student_status(session, student.id)

    def get_live(self, current_user: AuthUser) -> dict:
        """Role-aware live attendance state for polling clients."""
        if "teacher" in current_user.roles or "admin" in current_user.roles:
            teacher = self._repo.get_teacher_by_user_id(current_user.id)
            if not teacher:
                raise NotFoundError("Teacher profile not found")
            active = self._repo.get_active_session_for_teacher(teacher.id)
            detail = self._repo.get_session_by_id(active.id) if active else None
            return {"detail": detail, "joinable": []}

        if "student" in current_user.roles:
            student = self._require_student(current_user)
            sessions = self._repo.list_live_sessions_for_student(student)
            joinable = [
                self._repo.serialize_joinable_session(session, student.id)
                for session in sessions
            ]
            return {"detail": None, "joinable": joinable}

        raise ForbiddenError("Access denied")

    def list_history(
        self,
        current_user: AuthUser,
        *,
        search: str | None = None,
        status: str | None = None,
    ):
        teacher = self._require_teacher(current_user)
        parsed_status = None
        if status and status.upper() != "ALL":
            try:
                parsed_status = AttendanceSessionStatus(status.upper())
            except ValueError as exc:
                raise ValidationError("Invalid status filter") from exc
        return self._repo.list_history(
            teacher.id,
            search=search,
            status=parsed_status,
        )

    def get_history(
        self,
        current_user: AuthUser,
        *,
        search: str | None = None,
        class_id: UUID | None = None,
        subject_id: UUID | None = None,
        student_id: UUID | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> dict:
        teacher = self._require_teacher(current_user)
        records = self._repo.list_teacher_attendance_records(teacher.id)
        summaries = self._repo.list_teacher_summaries(teacher.id)

        filtered_records = [
            record
            for record in records
            if self._record_matches_filters(
                record,
                search=search,
                class_id=class_id,
                subject_id=subject_id,
                student_id=student_id,
                date_from=date_from,
                date_to=date_to,
            )
        ]
        filtered_session_ids = {record.session_id for record in filtered_records}
        timeline = [
            self._repo.serialize_timeline_item(summary)
            for summary in summaries
            if summary.session_id in filtered_session_ids
        ][:20]

        return {
            "items": [self._repo.serialize_report_record(record) for record in filtered_records],
            "stats": self._build_record_stats(filtered_records),
            "sessions": timeline,
            "class_options": self._build_class_options(records),
            "subject_options": self._build_subject_options(records),
            "student_options": self._build_student_options(records),
        }

    def get_session_report(self, current_user: AuthUser, session_id: UUID) -> dict:
        teacher = self._require_teacher(current_user)
        session = self._repo.get_session_by_id(session_id)
        if not session or session.teacher_id != teacher.id:
            raise NotFoundError("Session not found")

        summary = self._repo.get_session_summary(session_id)
        summary_payload = (
            self._repo.serialize_summary(summary)
            if summary
            else self._build_summary_from_session(session)
        )
        records = sorted(
            (self._repo.serialize_report_record(record) for record in session.records),
            key=lambda item: (item["student_name"].lower(), item["roll_number"].lower()),
        )
        return {"summary": summary_payload, "records": records}

    def get_student_attendance(self, current_user: AuthUser) -> dict:
        student = self._require_student(current_user)
        records = self._repo.list_student_attendance_records(student.id)
        total_sessions = len(records)
        present_count = sum(1 for record in records if record.status == AttendanceRecordStatus.PRESENT)
        overall = round((present_count / total_sessions) * 100) if total_sessions else 0

        subject_groups: dict[UUID, list] = defaultdict(list)
        month_groups: dict[str, list] = defaultdict(list)
        calendar: list[dict] = []
        recent_sessions: list[dict] = []

        for record in records:
            try:
                payload = self._repo.serialize_report_record(record)
            except ValueError:
                continue
            subject_groups[record.subject_id].append(record)
            month_key = payload["session_date"][:7]
            month_groups[month_key].append(record)
            calendar.append(
                {
                    "date": payload["session_date"],
                    "status": payload["status"],
                    "class_name": payload["class_name"],
                    "subject_name": payload["subject_name"],
                }
            )
            recent_sessions.append(
                {
                    "id": payload["session_id"],
                    "class_id": payload["class_id"],
                    "class_name": payload["class_name"],
                    "class_code": payload["class_code"],
                    "subject_name": payload["subject_name"],
                    "date": payload["session_date"],
                    "start_time": payload["session_time"],
                    "end_time": payload["session_time"],
                    "room": payload["room"],
                    "present": 1 if payload["status"] == AttendanceRecordStatus.PRESENT.value else 0,
                    "absent": 1 if payload["status"] == AttendanceRecordStatus.ABSENT.value else 0,
                    "late": 1 if payload["status"] == AttendanceRecordStatus.LATE.value else 0,
                    "proxy_flags": 1 if (payload["proxy_score"] or 0) >= 70 else 0,
                    "total_students": 1,
                    "attendance_rate": 100 if payload["status"] == AttendanceRecordStatus.PRESENT.value else 0,
                }
            )

        subject_breakdown = []
        for items in subject_groups.values():
            sample = items[0]
            present = sum(1 for record in items if record.status == AttendanceRecordStatus.PRESENT)
            total = len(items)
            subject_breakdown.append(
                {
                    "subject_id": str(sample.subject_id),
                    "subject_name": sample.session.subject.name if sample.session and sample.session.subject else "",
                    "present": present,
                    "total": total,
                    "attendance_percentage": round((present / total) * 100) if total else 0,
                }
            )
        subject_breakdown.sort(key=lambda item: item["attendance_percentage"], reverse=True)

        monthly_trend = []
        for month_key, items in sorted(month_groups.items()):
            present = sum(1 for record in items if record.status == AttendanceRecordStatus.PRESENT)
            absent = sum(1 for record in items if record.status == AttendanceRecordStatus.ABSENT)
            total = len(items)
            monthly_trend.append(
                {
                    "month": month_key,
                    "present": present,
                    "absent": absent,
                    "total": total,
                    "attendance_percentage": round((present / total) * 100) if total else 0,
                }
            )

        return {
            "overall_attendance": overall,
            "total_sessions": total_sessions,
            "records": [
                self._repo.serialize_report_record(record)
                for record in records
                if self._can_serialize_report_record(record)
            ],
            "recent_sessions": recent_sessions[:10],
            "subject_breakdown": subject_breakdown,
            "monthly_trend": monthly_trend[-12:],
            "calendar": calendar,
        }

    def get_analytics(self, current_user: AuthUser) -> dict:
        teacher = self._require_teacher(current_user)
        records = self._repo.list_teacher_attendance_records(teacher.id)
        summaries = self._repo.list_teacher_summaries(teacher.id)
        now = datetime.now(UTC)

        average_attendance = (
            round(sum(summary.attendance_percentage for summary in summaries) / len(summaries))
            if summaries
            else 0
        )

        def average_for_window(days: int) -> int:
            cutoff = now - timedelta(days=days)
            window = [
                summary for summary in summaries if summary.started_at and as_utc(summary.started_at) >= cutoff
            ]
            if not window:
                return 0
            return round(sum(summary.attendance_percentage for summary in window) / len(window))

        absentees: dict[UUID, dict] = {}
        for record in records:
            item = absentees.setdefault(
                record.student_id,
                {
                    "student_id": str(record.student_id),
                    "student_name": record.student_name,
                    "roll_number": record.roll_number,
                    "absences": 0,
                    "total_sessions": 0,
                },
            )
            item["total_sessions"] += 1
            if record.status == AttendanceRecordStatus.ABSENT:
                item["absences"] += 1

        top_absentees = []
        for item in absentees.values():
            total = item["total_sessions"]
            present = total - item["absences"]
            item["attendance_percentage"] = round((present / total) * 100) if total else 0
            top_absentees.append(item)
        top_absentees.sort(
            key=lambda item: (-item["absences"], item["attendance_percentage"], item["student_name"].lower())
        )

        class_scores: dict[str, list[int]] = defaultdict(list)
        for summary in summaries:
            class_scores[f"{summary.course_id}::{summary.class_name} ({summary.class_code})"].append(
                summary.attendance_percentage
            )

        distribution = self._build_record_stats(records)
        return {
            "average_attendance": average_attendance,
            "total_sessions": len(summaries),
            "daily_attendance": average_for_window(1),
            "weekly_attendance": average_for_window(7),
            "monthly_attendance": average_for_window(30),
            "yearly_attendance": average_for_window(365),
            "live_sessions": 1 if self._repo.get_active_session_for_teacher(teacher.id) else 0,
            "trends": {
                "daily": self._build_summary_trend(summaries, "daily"),
                "weekly": self._build_summary_trend(summaries, "weekly"),
                "monthly": self._build_summary_trend(summaries, "monthly"),
                "yearly": self._build_summary_trend(summaries, "yearly"),
            },
            "top_absentees": top_absentees[:8],
            "distribution": distribution,
            "top_classes": [
                {
                    "id": key.split("::", 1)[0],
                    "label": key.split("::", 1)[1],
                    "secondary": f"{round(sum(values) / len(values))}% attendance",
                }
                for key, values in sorted(
                    class_scores.items(),
                    key=lambda item: sum(item[1]) / len(item[1]),
                    reverse=True,
                )[:6]
            ],
        }

    def build_snapshot(self, session_id: UUID) -> dict | None:
        from app.core.config import get_settings

        return self._repo.build_live_snapshot(session_id, get_settings())

    def _auto_start_bluetooth_if_needed(self, session) -> None:
        if self._settings is None:
            return
        if session.verification_method not in (
            VerificationMethod.BLUETOOTH,
            VerificationMethod.BLUETOOTH_FACE,
        ):
            return
        bluetooth_session = session.bluetooth_session
        if (
            bluetooth_session is not None
            and bluetooth_session.status == BluetoothSessionStatus.ACTIVE
        ):
            return

        bt_repo = SqlAlchemyBluetoothRepository(self._repo._session)
        beacon_name = bt_repo.default_beacon_name(session.session_code)
        threshold = self._settings.bluetooth_rssi_threshold_default
        power = self._settings.bluetooth_default_tx_power
        distance = self._settings.bluetooth_default_range_meters
        message = f"{session.id}:{beacon_name}:{threshold}".encode("utf-8")
        signature = hmac.new(
            self._settings.jwt_secret_key.encode("utf-8"),
            message,
            hashlib.sha256,
        ).hexdigest()
        bt_repo.start_bluetooth_session(
            session,
            beacon_name=beacon_name,
            rssi_threshold=threshold,
            tx_power=power,
            range_meters=distance,
            payload_signature=signature,
            nonce_ttl_seconds=self._settings.bluetooth_nonce_ttl_seconds,
        )

    @staticmethod
    def _can_serialize_report_record(record) -> bool:
        session = record.session
        course_id = record.course_id or (session.course_id if session else None)
        subject_id = record.subject_id or (session.subject_id if session else None)
        teacher_id = record.teacher_id or (session.teacher_id if session else None)
        return course_id is not None and subject_id is not None and teacher_id is not None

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

    def _authorize_record_access(self, current_user: AuthUser, record) -> None:
        if "admin" in current_user.roles:
            return
        if "teacher" in current_user.roles:
            teacher = self._repo.get_teacher_by_user_id(current_user.id)
            if teacher and record.session and record.session.teacher_id == teacher.id:
                return
        if "student" in current_user.roles:
            student = self._repo.get_student_by_user_id(current_user.id)
            if student and record.student_id == student.id:
                return
        raise ForbiddenError("You do not have access to this attendance record")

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
        context = self._repo.build_proxy_risk_context(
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
        self._repo.upsert_attendance_verification(record, assessment)

    def _record_matches_filters(
        self,
        record,
        *,
        search: str | None,
        class_id: UUID | None,
        subject_id: UUID | None,
        student_id: UUID | None,
        date_from: str | None,
        date_to: str | None,
    ) -> bool:
        payload = self._repo.serialize_report_record(record)
        if class_id and record.course_id != class_id:
            return False
        if subject_id and record.subject_id != subject_id:
            return False
        if student_id and record.student_id != student_id:
            return False
        if date_from and payload["session_date"] < date_from:
            return False
        if date_to and payload["session_date"] > date_to:
            return False
        if search:
            query = search.strip().lower()
            if query:
                haystack = " ".join(
                    [
                        payload["student_name"],
                        payload["roll_number"],
                        payload["class_name"],
                        payload["class_code"],
                        payload["subject_name"],
                        payload["teacher_name"],
                    ]
                ).lower()
                if query not in haystack:
                    return False
        return True

    def _build_record_stats(self, records) -> dict:
        present = sum(1 for record in records if record.status == AttendanceRecordStatus.PRESENT)
        absent = sum(1 for record in records if record.status == AttendanceRecordStatus.ABSENT)
        late = sum(1 for record in records if record.status == AttendanceRecordStatus.LATE)
        proxy = sum(1 for record in records if record.verification and record.verification.risk_score >= 70)
        return {
            "present": present,
            "absent": absent,
            "late": late,
            "proxy_suspicion": proxy,
            "total": len(records),
        }

    def _build_class_options(self, records) -> list[dict]:
        seen: dict[UUID, dict] = {}
        for record in records:
            if record.course_id not in seen:
                course = record.session.course if record.session else None
                seen[record.course_id] = {
                    "id": str(record.course_id),
                    "label": course.name if course else "",
                    "secondary": course.code if course else None,
                }
        return sorted(seen.values(), key=lambda item: item["label"].lower())

    def _build_subject_options(self, records) -> list[dict]:
        seen: dict[UUID, dict] = {}
        for record in records:
            if record.subject_id not in seen:
                subject = record.session.subject if record.session else None
                seen[record.subject_id] = {
                    "id": str(record.subject_id),
                    "label": subject.name if subject else "",
                    "secondary": None,
                }
        return sorted(seen.values(), key=lambda item: item["label"].lower())

    def _build_student_options(self, records) -> list[dict]:
        seen: dict[UUID, dict] = {}
        for record in records:
            if record.student_id not in seen:
                seen[record.student_id] = {
                    "id": str(record.student_id),
                    "label": record.student_name,
                    "secondary": record.roll_number,
                }
        return sorted(seen.values(), key=lambda item: item["label"].lower())

    def _build_summary_trend(self, summaries, granularity: str) -> list[dict]:
        buckets: dict[str, list] = defaultdict(list)
        for summary in summaries:
            dt = as_utc(summary.started_at or summary.created_at)
            if granularity == "daily":
                key = dt.strftime("%Y-%m-%d")
            elif granularity == "weekly":
                iso_year, iso_week, _ = dt.isocalendar()
                key = f"{iso_year}-W{iso_week:02d}"
            elif granularity == "monthly":
                key = dt.strftime("%Y-%m")
            else:
                key = dt.strftime("%Y")
            buckets[key].append(summary)

        points = []
        for key in sorted(buckets):
            items = buckets[key]
            present = sum(item.present_count for item in items)
            absent = sum(item.absent_count for item in items)
            sessions = len(items)
            attendance = round(sum(item.attendance_percentage for item in items) / sessions) if sessions else 0
            points.append(
                {
                    "label": key,
                    "attendance_percentage": attendance,
                    "present": present,
                    "absent": absent,
                    "sessions": sessions,
                }
            )

        limits = {"daily": 14, "weekly": 8, "monthly": 12, "yearly": 5}
        return points[-limits[granularity]:]

    def _build_summary_from_session(self, session) -> dict:
        teacher_user = session.teacher.user if session.teacher else None
        absent = sum(1 for record in session.records if record.status == AttendanceRecordStatus.ABSENT)
        late = sum(1 for record in session.records if record.status == AttendanceRecordStatus.LATE)
        expected = session.expected_count or max(1, len(session.records))
        return {
            "session_id": str(session.id),
            "session_code": session.session_code,
            "class_id": str(session.course_id),
            "class_name": session.course.name if session.course else "",
            "class_code": session.course.code if session.course else "",
            "subject_id": str(session.subject_id),
            "subject_name": session.subject.name if session.subject else "",
            "teacher_id": str(session.teacher_id),
            "teacher_name": (
                f"{teacher_user.first_name} {teacher_user.last_name}" if teacher_user else ""
            ),
            "started_at": session.started_at,
            "ended_at": session.ended_at,
            "expected_count": session.expected_count,
            "present_count": session.present_count,
            "absent_count": absent,
            "late_count": late,
            "attendance_percentage": round((session.present_count / expected) * 100) if expected else 0,
            "verification_method": session.verification_method.value,
            "room": session.course.classroom_id if session.course else None,
        }
