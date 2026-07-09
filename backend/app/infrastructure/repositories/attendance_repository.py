"""SQLAlchemy attendance session repository."""

from __future__ import annotations

import secrets
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.application.risk.proxy_risk_engine import ProxyRiskAssessment, ProxyRiskContext
from app.core.config import Settings
from app.core.logging import get_logger
from app.core.utils import as_utc
from app.infrastructure.database.attendance_enums import (
    AttendanceRecordStatus,
    AttendanceSessionStatus,
    ProxyRiskStatus,
    SessionEventType,
    VerificationMethod,
)
from app.infrastructure.database.models.attendance_record import AttendanceRecord
from app.infrastructure.database.models.attendance_session import AttendanceSession
from app.infrastructure.database.models.attendance_summary import AttendanceSummary
from app.infrastructure.database.models.attendance_verification import AttendanceVerification
from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.session_event import SessionEvent
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.subject import Subject
from app.infrastructure.database.models.teacher import Teacher

logger = get_logger(__name__)
from app.infrastructure.database.models.user import User


class SqlAlchemyAttendanceRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_teacher_by_user_id(self, user_id: UUID) -> Teacher | None:
        return self._session.scalars(
            select(Teacher).where(Teacher.user_id == user_id)
        ).one_or_none()

    def get_student_by_user_id(self, user_id: UUID) -> Student | None:
        return self._session.scalars(
            select(Student)
            .options(joinedload(Student.user), joinedload(Student.registered_devices))
            .where(Student.user_id == user_id)
        ).unique().one_or_none()

    def list_teacher_courses(self, teacher_id: UUID) -> list[Course]:
        stmt = (
            select(Course)
            .options(joinedload(Course.subject))
            .where(Course.teacher_id == teacher_id)
            .order_by(Course.name)
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_institution_subjects(self, institution_id: UUID) -> list[Subject]:
        stmt = (
            select(Subject)
            .where(Subject.institution_id == institution_id)
            .order_by(Subject.name)
        )
        return list(self._session.scalars(stmt).all())

    def ensure_teacher_catalog(self, teacher: Teacher) -> None:
        """Create a default subject/course when a teacher has none."""
        courses = self.list_teacher_courses(teacher.id)
        if courses:
            return

        subject = Subject(
            institution_id=teacher.institution_id,
            code="GEN101",
            name="General Studies",
        )
        self._session.add(subject)
        self._session.flush()

        course = Course(
            institution_id=teacher.institution_id,
            subject_id=subject.id,
            teacher_id=teacher.id,
            code="GEN101",
            name="General Class",
            section="A",
            semester=1,
            academic_year="2025-26",
        )
        self._session.add(course)
        self._session.flush()

    def get_course_for_teacher(self, course_id: UUID, teacher_id: UUID) -> Course | None:
        return self._session.scalars(
            select(Course)
            .options(joinedload(Course.subject))
            .where(Course.id == course_id, Course.teacher_id == teacher_id)
        ).unique().one_or_none()

    def get_subject(self, subject_id: UUID, institution_id: UUID) -> Subject | None:
        return self._session.scalars(
            select(Subject).where(
                Subject.id == subject_id,
                Subject.institution_id == institution_id,
            )
        ).one_or_none()

    def get_active_session_for_teacher(self, teacher_id: UUID) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .where(
                AttendanceSession.teacher_id == teacher_id,
                AttendanceSession.status.in_(
                    [AttendanceSessionStatus.ACTIVE, AttendanceSessionStatus.PAUSED]
                ),
            )
            .order_by(AttendanceSession.created_at.desc())
            .limit(1)
        )
        return self._session.scalars(stmt).one_or_none()

    def get_session_by_id(self, session_id: UUID) -> AttendanceSession | None:
        return self._load_session(session_id)

    def get_session_by_code(self, session_code: str) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .where(AttendanceSession.session_code == session_code.upper().strip())
            .limit(1)
        )
        session = self._session.scalars(stmt).one_or_none()
        if session is None:
            return None
        return self._load_session(session.id)

    def start_session(
        self,
        *,
        teacher: Teacher,
        course: Course,
        subject: Subject,
        verification_method: VerificationMethod,
        duration_minutes: int,
    ) -> AttendanceSession:
        existing = self.get_active_session_for_teacher(teacher.id)
        if existing:
            raise ValueError("An active session already exists")

        now = datetime.now(UTC)
        session = AttendanceSession(
            institution_id=teacher.institution_id,
            course_id=course.id,
            teacher_id=teacher.id,
            subject_id=subject.id,
            session_code=self._generate_session_code(),
            status=AttendanceSessionStatus.ACTIVE,
            verification_method=verification_method,
            duration_minutes=duration_minutes,
            started_at=now,
            expires_at=now + timedelta(minutes=duration_minutes),
            metadata_={"bluetooth_ready": False, "face_ready": False},
        )
        self._session.add(session)
        self._session.flush()

        roster = self._roster_for_course(course)
        session.expected_count = len(roster)
        session.pending_count = 0
        session.present_count = 0

        self._add_event(
            session.id,
            SessionEventType.SESSION,
            "Session started",
            f"{course.name} · {subject.name} · Code {session.session_code}",
        )
        self._session.flush()
        return self._load_session(session.id)  # type: ignore[return-value]

    def list_live_sessions_for_student(self, student: Student) -> list[AttendanceSession]:
        enrolled_course_ids = self._session.scalars(
            select(Enrollment.course_id).where(Enrollment.student_id == student.id)
        ).all()
        if not enrolled_course_ids:
            return []

        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
            )
            .where(
                AttendanceSession.course_id.in_(enrolled_course_ids),
                AttendanceSession.status == AttendanceSessionStatus.ACTIVE,
            )
            .order_by(AttendanceSession.started_at.desc())
        )
        sessions = list(self._session.scalars(stmt).unique().all())
        return [
            session
            for session in sessions
            if not self._compute_timer(session)["is_expired"]
        ]

    def get_student_active_session(self, student: Student) -> AttendanceSession | None:
        sessions = self.list_live_sessions_for_student(student)
        return sessions[0] if sessions else None

    def get_student_record(
        self,
        session_id: UUID,
        student_id: UUID,
    ) -> AttendanceRecord | None:
        return self._session.scalars(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session_id,
                AttendanceRecord.student_id == student_id,
            )
        ).one_or_none()

    def get_attendance_record_by_id(self, attendance_id: UUID) -> AttendanceRecord | None:
        stmt = (
            select(AttendanceRecord)
            .options(
                joinedload(AttendanceRecord.session)
                .joinedload(AttendanceSession.teacher)
                .joinedload(Teacher.user),
                joinedload(AttendanceRecord.session).joinedload(AttendanceSession.course),
                joinedload(AttendanceRecord.student).joinedload(Student.user),
                joinedload(AttendanceRecord.student).joinedload(Student.registered_devices),
                joinedload(AttendanceRecord.verification),
            )
            .where(AttendanceRecord.id == attendance_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def build_proxy_risk_context(
        self,
        record: AttendanceRecord,
        *,
        device_fingerprint: str | None,
        browser: str | None,
        operating_system: str | None,
        user_agent: str | None,
        ip_address: str | None,
        gps_latitude: float | None,
        gps_longitude: float | None,
    ) -> ProxyRiskContext:
        history = list(
            self._session.scalars(
                select(AttendanceRecord)
                .options(joinedload(AttendanceRecord.session))
                .where(
                    AttendanceRecord.student_id == record.student_id,
                    AttendanceRecord.id != record.id,
                )
                .order_by(AttendanceRecord.created_at.desc())
            )
            .unique()
            .all()
        )

        joined_at = record.verified_at or record.created_at
        recent_cutoff = as_utc(joined_at) - timedelta(days=30)
        recent_attendance_count = sum(
            1 for item in history if as_utc(item.created_at) >= recent_cutoff
        )

        join_offsets: list[int] = []
        previous_ips: list[str] = []
        for item in history:
            if item.session and item.session.started_at:
                offset = int(
                    (
                        as_utc(item.verified_at or item.created_at)
                        - as_utc(item.session.started_at)
                    ).total_seconds()
                )
                join_offsets.append(offset)

            payload = item.verification_payload or {}
            risk_inputs = payload.get("risk_inputs") or {}
            previous_ip = risk_inputs.get("ip_address") or payload.get("ip_address")
            if previous_ip:
                previous_ips.append(str(previous_ip))

        devices = [device for device in (record.student.registered_devices or []) if device.is_active]
        return ProxyRiskContext(
            attendance_id=record.id,
            student_id=record.student_id,
            session_id=record.session_id,
            joined_at=joined_at,
            session_started_at=record.session.started_at if record.session else None,
            device_fingerprint=device_fingerprint,
            browser=browser,
            operating_system=operating_system,
            user_agent=user_agent,
            ip_address=ip_address,
            gps_latitude=gps_latitude,
            gps_longitude=gps_longitude,
            previous_attendance_count=len(history),
            recent_attendance_count=recent_attendance_count,
            average_join_offset_seconds=(
                (sum(join_offsets) / len(join_offsets)) if join_offsets else None
            ),
            known_device_fingerprints=[device.fingerprint for device in devices],
            known_browsers=[device.browser for device in devices],
            known_operating_systems=[device.platform for device in devices],
            previous_ip_addresses=previous_ips,
            multiple_devices=len({device.fingerprint for device in devices}) > 1,
        )

    def upsert_attendance_verification(
        self,
        record: AttendanceRecord,
        assessment: ProxyRiskAssessment,
    ) -> AttendanceVerification:
        verification = record.verification
        if verification is None:
            verification = AttendanceVerification(
                attendance_id=record.id,
                risk_score=assessment.risk_score,
                confidence=assessment.confidence,
                reason=assessment.reason,
                status=assessment.status,
            )
            self._session.add(verification)
            record.verification = verification
        else:
            verification.risk_score = assessment.risk_score
            verification.confidence = assessment.confidence
            verification.reason = assessment.reason
            verification.status = assessment.status
            verification.created_at = datetime.now(UTC)

        payload = dict(record.verification_payload or {})
        payload["risk_inputs"] = assessment.signal_snapshot["inputs"]
        payload["risk"] = {
            "engine_version": assessment.signal_snapshot["engine_version"],
            "risk_score": assessment.risk_score,
            "confidence": assessment.confidence,
            "status": assessment.status.value,
            "reason": assessment.reason,
            "examples": assessment.examples,
            "factors": assessment.signal_snapshot["factors"],
            "history": assessment.signal_snapshot["history"],
        }
        record.verification_payload = payload
        self._session.flush()
        return verification

    def student_join_session(self, student: Student, session_id: UUID) -> AttendanceRecord:
        session = self._load_session(session_id)
        if not session:
            raise ValueError("Session not found")
        if session.status != AttendanceSessionStatus.ACTIVE:
            raise ValueError("Session is not live")
        if self._compute_timer(session)["is_expired"]:
            raise ValueError("Session has expired")

        if not self._student_eligible_for_course(student, session.course_id):
            raise ValueError("You are not enrolled in this class")

        existing = self.get_student_record(session_id, student.id)
        if existing:
            raise ValueError("Already joined this session")

        user = student.user
        now = datetime.now(UTC)
        record = AttendanceRecord(
            institution_id=student.institution_id,
            session_id=session.id,
            student_id=student.id,
            course_id=session.course_id,
            subject_id=session.subject_id,
            teacher_id=session.teacher_id,
            status=AttendanceRecordStatus.PRESENT,
            verification_method=VerificationMethod.MANUAL,
            verified_at=now,
            joined_at=now,
            student_name=f"{user.first_name} {user.last_name}" if user else "Student",
            roll_number=student.roll_number,
            verification_payload={"source": "manual_join"},
        )
        self._session.add(record)
        session.present_count += 1

        self._add_event(
            session.id,
            SessionEventType.CHECK_IN,
            "Attendance recorded",
            f"{record.student_name} marked present via student portal",
            student_name=record.student_name,
        )
        self._session.flush()
        return record

    def mark_student_present_with_verification(
        self,
        student: Student,
        session_id: UUID,
        *,
        verification_method: VerificationMethod,
        verified_at: datetime,
        verification_payload: dict | None = None,
        joined_at: datetime | None = None,
    ) -> AttendanceRecord:
        session = self._load_session(session_id)
        if not session:
            raise ValueError("Session not found")
        if session.status != AttendanceSessionStatus.ACTIVE:
            raise ValueError("Session is not live")
        if self._compute_timer(session)["is_expired"]:
            raise ValueError("Session has expired")
        if not self._student_eligible_for_course(student, session.course_id):
            raise ValueError("You are not enrolled in this class")

        existing = self.get_student_record(session_id, student.id)
        if existing:
            raise ValueError("Already joined this session")

        user = student.user
        student_name = f"{user.first_name} {user.last_name}" if user else "Student"
        record = AttendanceRecord(
            institution_id=student.institution_id,
            session_id=session.id,
            student_id=student.id,
            course_id=session.course_id,
            subject_id=session.subject_id,
            teacher_id=session.teacher_id,
            status=AttendanceRecordStatus.PRESENT,
            verification_method=verification_method,
            verified_at=verified_at,
            joined_at=joined_at or verified_at,
            student_name=student_name,
            roll_number=student.roll_number,
            verification_payload=verification_payload,
        )
        self._session.add(record)
        session.present_count += 1

        if verification_method in (
            VerificationMethod.FACE,
            VerificationMethod.BLUETOOTH_FACE,
        ):
            self._add_event(
                session.id,
                SessionEventType.FACE_VERIFIED,
                "Face verified",
                f"{student_name} passed face verification",
                student_name=student_name,
            )

        self._add_event(
            session.id,
            SessionEventType.ATTENDANCE_MARKED,
            "Attendance marked",
            f"{student_name} marked present via {verification_method.value.replace('_', ' + ').title()}",
            student_name=student_name,
        )
        self._session.flush()
        return record

    def student_can_view_session(self, student: Student, session_id: UUID) -> bool:
        session = self._load_session(session_id)
        if not session:
            return False
        if not self._student_eligible_for_course(student, session.course_id):
            return False
        return session.status in (
            AttendanceSessionStatus.ACTIVE,
            AttendanceSessionStatus.PAUSED,
            AttendanceSessionStatus.CLOSED,
        )

    def pause_session(self, session_id: UUID, teacher_id: UUID) -> AttendanceSession:
        session = self._require_teacher_session(session_id, teacher_id)
        if session.status != AttendanceSessionStatus.ACTIVE:
            raise ValueError("Only active sessions can be paused")
        session.status = AttendanceSessionStatus.PAUSED
        session.paused_at = datetime.now(UTC)
        self._add_event(session.id, SessionEventType.SESSION, "Session paused", "Timer suspended")
        self._session.flush()
        return self._load_session(session.id)  # type: ignore[return-value]

    def resume_session(self, session_id: UUID, teacher_id: UUID) -> AttendanceSession:
        session = self._require_teacher_session(session_id, teacher_id)
        if session.status != AttendanceSessionStatus.PAUSED:
            raise ValueError("Only paused sessions can be resumed")
        if session.paused_at:
            paused_seconds = int(
                (datetime.now(UTC) - as_utc(session.paused_at)).total_seconds()
            )
            session.total_paused_seconds += max(0, paused_seconds)
            if session.expires_at:
                session.expires_at += timedelta(seconds=paused_seconds)
        session.status = AttendanceSessionStatus.ACTIVE
        session.paused_at = None
        self._add_event(session.id, SessionEventType.SESSION, "Session resumed", "Timer running")
        self._session.flush()
        return self._load_session(session.id)  # type: ignore[return-value]

    def end_session(self, session_id: UUID, teacher_id: UUID) -> AttendanceSession:
        session = self._require_teacher_session(session_id, teacher_id)
        if session.status == AttendanceSessionStatus.CLOSED:
            raise ValueError("Session already ended")
        self._finalize_missing_records(session)
        session.status = AttendanceSessionStatus.CLOSED
        session.ended_at = datetime.now(UTC)
        self._upsert_summary(session)
        self._add_event(
            session.id,
            SessionEventType.SESSION,
            "Session ended",
            f"{session.present_count} of {session.expected_count} marked present",
        )
        self._session.flush()
        return self._load_session(session.id)  # type: ignore[return-value]

    def list_teacher_attendance_records(self, teacher_id: UUID) -> list[AttendanceRecord]:
        stmt = (
            select(AttendanceRecord)
            .options(
                joinedload(AttendanceRecord.session)
                .joinedload(AttendanceSession.course),
                joinedload(AttendanceRecord.session).joinedload(AttendanceSession.subject),
                joinedload(AttendanceRecord.session)
                .joinedload(AttendanceSession.teacher)
                .joinedload(Teacher.user),
                joinedload(AttendanceRecord.student).joinedload(Student.user),
                joinedload(AttendanceRecord.verification),
            )
            .where(AttendanceRecord.teacher_id == teacher_id)
            .order_by(AttendanceRecord.created_at.desc())
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_student_attendance_records(self, student_id: UUID) -> list[AttendanceRecord]:
        stmt = (
            select(AttendanceRecord)
            .options(
                joinedload(AttendanceRecord.session)
                .joinedload(AttendanceSession.course),
                joinedload(AttendanceRecord.session).joinedload(AttendanceSession.subject),
                joinedload(AttendanceRecord.session)
                .joinedload(AttendanceSession.teacher)
                .joinedload(Teacher.user),
                joinedload(AttendanceRecord.student).joinedload(Student.user),
                joinedload(AttendanceRecord.verification),
            )
            .where(AttendanceRecord.student_id == student_id)
            .order_by(AttendanceRecord.created_at.desc())
        )
        return list(self._session.scalars(stmt).unique().all())

    def get_session_summary(self, session_id: UUID) -> AttendanceSummary | None:
        return self._session.scalars(
            select(AttendanceSummary).where(AttendanceSummary.session_id == session_id)
        ).one_or_none()

    def list_teacher_summaries(self, teacher_id: UUID) -> list[AttendanceSummary]:
        stmt = (
            select(AttendanceSummary)
            .where(AttendanceSummary.teacher_id == teacher_id)
            .order_by(AttendanceSummary.started_at.desc(), AttendanceSummary.created_at.desc())
        )
        return list(self._session.scalars(stmt).all())

    def list_history(
        self,
        teacher_id: UUID,
        *,
        search: str | None = None,
        status: AttendanceSessionStatus | None = None,
        limit: int = 50,
    ) -> list[AttendanceSession]:
        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
            )
            .where(AttendanceSession.teacher_id == teacher_id)
            .order_by(AttendanceSession.created_at.desc())
            .limit(limit)
        )
        if status:
            stmt = stmt.where(AttendanceSession.status == status)
        if search:
            term = f"%{search.strip().lower()}%"
            stmt = (
                stmt.join(Course)
                .join(Subject)
                .where(
                    or_(
                        func.lower(AttendanceSession.session_code).like(term),
                        func.lower(Course.name).like(term),
                        func.lower(Course.code).like(term),
                        func.lower(Subject.name).like(term),
                    )
                )
            )
        return list(self._session.scalars(stmt).unique().all())

    def serialize_joinable_session(
        self,
        session: AttendanceSession,
        student_id: UUID,
    ) -> dict:
        teacher_user = session.teacher.user if session.teacher else None
        record = self.get_student_record(session.id, student_id)
        timer = self._compute_timer(session)
        return {
            "session_id": str(session.id),
            "session_code": session.session_code,
            "class_name": session.course.name if session.course else "",
            "class_code": session.course.code if session.course else "",
            "subject_name": session.subject.name if session.subject else "",
            "teacher_name": (
                f"{teacher_user.first_name} {teacher_user.last_name}" if teacher_user else ""
            ),
            "status": session.status.value,
            "verification_method": session.verification_method.value,
            "duration_minutes": session.duration_minutes,
            "joined": record is not None,
            "my_status": record.status.value if record else None,
            "joined_at": (record.verified_at or record.created_at) if record else None,
            "timer": timer,
        }

    def serialize_student_status(
        self,
        session: AttendanceSession,
        student_id: UUID,
    ) -> dict:
        record = self.get_student_record(session.id, student_id)
        timer = self._compute_timer(session)
        can_join = (
            session.status == AttendanceSessionStatus.ACTIVE
            and not timer["is_expired"]
            and record is None
        )
        return {
            "session_id": str(session.id),
            "session_code": session.session_code,
            "status": session.status.value,
            "joined": record is not None,
            "can_join": can_join,
            "my_status": record.status.value if record else None,
            "verification_method": (
                record.verification_method.value if record and record.verification_method else None
            ),
            "joined_at": (record.verified_at or record.created_at) if record else None,
            "timer": timer,
        }

    def simulate_next_check_in(self, session_id: UUID, settings: Settings) -> None:
        session = self._load_session(session_id)
        if not session or session.status != AttendanceSessionStatus.ACTIVE:
            return

        pending = self._session.scalars(
            select(AttendanceRecord)
            .where(
                AttendanceRecord.session_id == session_id,
                AttendanceRecord.status == AttendanceRecordStatus.PENDING,
            )
            .order_by(AttendanceRecord.created_at)
            .limit(1)
        ).one_or_none()

        if not pending:
            return

        now = datetime.now(UTC)
        pending.status = AttendanceRecordStatus.PRESENT
        pending.verification_method = self._simulated_method(session.verification_method)
        pending.verified_at = now
        pending.verification_payload = {"simulated": True, "source": "session_engine"}

        session.present_count += 1
        session.pending_count = max(0, session.pending_count - 1)

        self._add_event(
            session_id,
            SessionEventType.CHECK_IN,
            "Student checked in",
            f"{pending.student_name} marked present",
            student_name=pending.student_name,
        )
        self._session.flush()

    def build_live_snapshot(self, session_id: UUID, settings: Settings) -> dict | None:
        session = self._load_session(session_id)
        if not session:
            return None

        timer = self._compute_timer(session)
        return {
            "type": "session_update",
            "session": self.serialize_session(
                session,
                timer,
                frontend_url=settings.attendance_public_url,
                include_qr=True,
            ),
            "records": [self.serialize_record(r) for r in session.records[:50]],
            "events": [self.serialize_event(e) for e in session.events[:20]],
        }

    def serialize_session(
        self,
        session: AttendanceSession,
        timer: dict | None = None,
        *,
        frontend_url: str | None = None,
        include_qr: bool = False,
    ) -> dict:
        teacher_user = session.teacher.user if session.teacher else None
        timer = timer or self._compute_timer(session)
        expected = session.expected_count or 1
        attendance_pct = round((session.present_count / expected) * 100)
        absent = max(
            0,
            session.expected_count - session.present_count - session.pending_count,
        )
        join_url = (
            self._build_session_join_url(frontend_url, session.session_code)
            if frontend_url
            else None
        )
        if join_url:
            logger.info(
                "Generated attendance QR join URL session_code=%s join_url=%s",
                session.session_code,
                join_url,
            )

        return {
            "id": str(session.id),
            "session_code": session.session_code,
            "status": session.status.value,
            "verification_method": session.verification_method.value,
            "duration_minutes": session.duration_minutes,
            "teacher_name": (
                f"{teacher_user.first_name} {teacher_user.last_name}" if teacher_user else ""
            ),
            "class_name": session.course.name if session.course else "",
            "class_code": session.course.code if session.course else "",
            "subject_name": session.subject.name if session.subject else "",
            "present_count": session.present_count,
            "pending_count": session.pending_count,
            "absent_count": absent,
            "expected_count": session.expected_count,
            "attendance_percentage": attendance_pct,
            "started_at": session.started_at.isoformat() if session.started_at else None,
            "ended_at": session.ended_at.isoformat() if session.ended_at else None,
            "expires_at": session.expires_at.isoformat() if session.expires_at else None,
            "join_url": join_url,
            "qr_svg": None,
            "timer": timer,
        }

    def serialize_record(self, record: AttendanceRecord) -> dict:
        risk_payload = (record.verification_payload or {}).get("risk") or {}
        return {
            "id": str(record.id),
            "student_id": str(record.student_id),
            "student_name": record.student_name,
            "roll_number": record.roll_number,
            "status": record.status.value,
            "verification_method": (
                record.verification_method.value if record.verification_method else None
            ),
            "verified_at": record.verified_at.isoformat() if record.verified_at else None,
            "risk_score": record.verification.risk_score if record.verification else None,
            "risk_confidence": (
                record.verification.confidence if record.verification else None
            ),
            "risk_status": (
                record.verification.status.value if record.verification else None
            ),
            "risk_reason": record.verification.reason if record.verification else None,
            "risk_examples": risk_payload.get("examples", []),
        }

    def serialize_event(self, event: SessionEvent) -> dict:
        return {
            "id": str(event.id),
            "event_type": event.event_type.value,
            "title": event.title,
            "description": event.description,
            "student_name": event.student_name,
            "timestamp": event.created_at.isoformat() if event.created_at else None,
        }

    def serialize_risk_item(self, record: AttendanceRecord) -> dict:
        if record.verification is None:
            raise ValueError("Attendance record has no verification")

        risk_payload = (record.verification_payload or {}).get("risk") or {}
        return {
            "verification_id": str(record.verification.id),
            "attendance_id": str(record.id),
            "student_id": str(record.student_id),
            "student_name": record.student_name,
            "roll_number": record.roll_number,
            "risk_score": record.verification.risk_score,
            "confidence": record.verification.confidence,
            "reason": record.verification.reason,
            "status": record.verification.status.value,
            "created_at": record.verification.created_at.isoformat()
            if record.verification.created_at
            else None,
            "examples": risk_payload.get("examples", []),
        }

    def build_risk_summary(
        self,
        *,
        session_id: UUID | None = None,
        attendance_id: UUID | None = None,
    ) -> dict:
        record: AttendanceRecord | None = None
        if attendance_id is not None:
            record = self.get_attendance_record_by_id(attendance_id)
            if record is None:
                raise ValueError("Attendance record not found")
            session_id = record.session_id

        if session_id is None:
            raise ValueError("session_id or attendance_id is required")

        session = self._load_session(session_id)
        if session is None:
            raise ValueError("Session not found")

        items = [
            self.serialize_risk_item(item)
            for item in session.records
            if item.verification is not None
        ]
        items.sort(key=lambda item: item["risk_score"], reverse=True)

        counts = {
            ProxyRiskStatus.LOW.value: 0,
            ProxyRiskStatus.MEDIUM.value: 0,
            ProxyRiskStatus.HIGH.value: 0,
            ProxyRiskStatus.CRITICAL.value: 0,
        }
        for item in items:
            counts[item["status"]] += 1

        average = round(
            sum(item["risk_score"] for item in items) / len(items)
        ) if items else 0

        return {
            "session_id": str(session.id),
            "attendance_id": str(record.id) if record else None,
            "average_risk_score": average,
            "highest_risk_score": items[0]["risk_score"] if items else 0,
            "total_verifications": len(items),
            "low_count": counts[ProxyRiskStatus.LOW.value],
            "medium_count": counts[ProxyRiskStatus.MEDIUM.value],
            "high_count": counts[ProxyRiskStatus.HIGH.value],
            "critical_count": counts[ProxyRiskStatus.CRITICAL.value],
            "items": items,
        }

    def serialize_report_record(self, record: AttendanceRecord) -> dict:
        session = record.session
        course = session.course if session else None
        subject = session.subject if session else None
        teacher_user = session.teacher.user if session and session.teacher else None
        session_dt = as_utc(session.started_at or record.created_at) if session else as_utc(record.created_at)
        course_id = record.course_id or (session.course_id if session else None)
        subject_id = record.subject_id or (session.subject_id if session else None)
        teacher_id = record.teacher_id or (session.teacher_id if session else None)
        if course_id is None or subject_id is None or teacher_id is None:
            raise ValueError("Attendance record is missing class, subject, or teacher linkage")
        return {
            "id": str(record.id),
            "session_id": str(record.session_id),
            "student_id": str(record.student_id),
            "student_name": record.student_name,
            "roll_number": record.roll_number,
            "photo_url": record.student.user.avatar_url
            if record.student and record.student.user
            else None,
            "class_id": str(course_id),
            "class_name": course.name if course else "",
            "class_code": course.code if course else "",
            "subject_id": str(subject_id),
            "subject_name": subject.name if subject else "",
            "teacher_id": str(teacher_id),
            "teacher_name": (
                f"{teacher_user.first_name} {teacher_user.last_name}" if teacher_user else ""
            ),
            "status": record.status.value,
            "join_time": record.joined_at,
            "verification_method": (
                record.verification_method.value if record.verification_method else None
            ),
            "created_at": record.created_at,
            "session_date": session_dt.date().isoformat(),
            "session_time": session_dt.strftime("%H:%M"),
            "proxy_score": record.verification.risk_score if record.verification else None,
            "room": course.classroom_id if course else None,
        }

    def serialize_summary(self, summary: AttendanceSummary) -> dict:
        session = self._load_session(summary.session_id)
        return {
            "session_id": str(summary.session_id),
            "session_code": session.session_code if session else "",
            "class_id": str(summary.course_id),
            "class_name": summary.class_name,
            "class_code": summary.class_code,
            "subject_id": str(summary.subject_id),
            "subject_name": summary.subject_name,
            "teacher_id": str(summary.teacher_id),
            "teacher_name": summary.teacher_name,
            "started_at": summary.started_at,
            "ended_at": summary.ended_at,
            "expected_count": summary.expected_count,
            "present_count": summary.present_count,
            "absent_count": summary.absent_count,
            "late_count": summary.late_count,
            "attendance_percentage": summary.attendance_percentage,
            "verification_method": (
                session.verification_method.value if session else VerificationMethod.NONE.value
            ),
            "room": session.course.classroom_id if session and session.course else None,
        }

    def serialize_timeline_item(self, summary: AttendanceSummary) -> dict:
        started = as_utc(summary.started_at or summary.created_at)
        ended = as_utc(summary.ended_at or summary.updated_at)
        proxy_flags = self._session.scalar(
            select(func.count(AttendanceVerification.id)).join(
                AttendanceRecord,
                AttendanceVerification.attendance_id == AttendanceRecord.id,
            ).where(
                AttendanceRecord.session_id == summary.session_id,
            )
        ) or 0
        return {
            "id": str(summary.session_id),
            "class_id": str(summary.course_id),
            "class_name": summary.class_name,
            "class_code": summary.class_code,
            "subject_name": summary.subject_name,
            "date": started.date().isoformat(),
            "start_time": started.strftime("%H:%M"),
            "end_time": ended.strftime("%H:%M"),
            "room": None,
            "present": summary.present_count,
            "absent": summary.absent_count,
            "late": summary.late_count,
            "proxy_flags": int(proxy_flags),
            "total_students": summary.expected_count,
            "attendance_rate": summary.attendance_percentage,
        }

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    def _load_session(self, session_id: UUID) -> AttendanceSession | None:
        stmt = (
            select(AttendanceSession)
            .options(
                joinedload(AttendanceSession.course),
                joinedload(AttendanceSession.subject),
                joinedload(AttendanceSession.teacher).joinedload(Teacher.user),
                joinedload(AttendanceSession.records).joinedload(AttendanceRecord.verification),
                joinedload(AttendanceSession.records)
                .joinedload(AttendanceRecord.student)
                .joinedload(Student.user),
                joinedload(AttendanceSession.summary),
                joinedload(AttendanceSession.events),
            )
            .where(AttendanceSession.id == session_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def _require_teacher_session(
        self,
        session_id: UUID,
        teacher_id: UUID,
    ) -> AttendanceSession:
        session = self._load_session(session_id)
        if not session or session.teacher_id != teacher_id:
            raise ValueError("Session not found")
        return session

    def _roster_for_course(self, course: Course) -> list[Student]:
        enrolled = self._session.scalars(
            select(Student)
            .join(Enrollment, Enrollment.student_id == Student.id)
            .options(joinedload(Student.user))
            .where(Enrollment.course_id == course.id)
        ).unique().all()
        return list(enrolled)

    def _student_eligible_for_course(self, student: Student, course_id: UUID) -> bool:
        enrolled = self._session.scalar(
            select(Enrollment.id).where(
                Enrollment.course_id == course_id,
                Enrollment.student_id == student.id,
            )
        )
        return enrolled is not None

    def _finalize_missing_records(self, session: AttendanceSession) -> None:
        existing_student_ids = {record.student_id for record in session.records}
        roster = self._roster_for_course(session.course)
        for student in roster:
            if student.id in existing_student_ids:
                continue
            user = student.user
            session.records.append(
                AttendanceRecord(
                    institution_id=student.institution_id,
                    session_id=session.id,
                    student_id=student.id,
                    course_id=session.course_id,
                    subject_id=session.subject_id,
                    teacher_id=session.teacher_id,
                    status=AttendanceRecordStatus.ABSENT,
                    verification_method=VerificationMethod.NONE,
                    verified_at=None,
                    joined_at=None,
                    student_name=(
                        f"{user.first_name} {user.last_name}" if user else "Student"
                    ),
                    roll_number=student.roll_number,
                    verification_payload={"source": "session_close_absent"},
                )
            )

        session.expected_count = len(roster)
        session.present_count = sum(
            1 for record in session.records if record.status == AttendanceRecordStatus.PRESENT
        )
        session.pending_count = sum(
            1 for record in session.records if record.status == AttendanceRecordStatus.PENDING
        )
        self._session.flush()

    def _upsert_summary(self, session: AttendanceSession) -> AttendanceSummary:
        teacher_user = session.teacher.user if session.teacher else None
        absent_count = sum(
            1 for record in session.records if record.status == AttendanceRecordStatus.ABSENT
        )
        late_count = sum(
            1 for record in session.records if record.status == AttendanceRecordStatus.LATE
        )
        expected = session.expected_count or max(1, len(session.records))
        attendance_percentage = round((session.present_count / expected) * 100) if expected else 0

        summary = session.summary
        if summary is None:
            summary = AttendanceSummary(
                institution_id=session.institution_id,
                session_id=session.id,
                course_id=session.course_id,
                subject_id=session.subject_id,
                teacher_id=session.teacher_id,
                class_name=session.course.name if session.course else "",
                class_code=session.course.code if session.course else "",
                subject_name=session.subject.name if session.subject else "",
                teacher_name=(
                    f"{teacher_user.first_name} {teacher_user.last_name}"
                    if teacher_user
                    else ""
                ),
                expected_count=session.expected_count,
                present_count=session.present_count,
                absent_count=absent_count,
                late_count=late_count,
                attendance_percentage=attendance_percentage,
                started_at=session.started_at,
                ended_at=session.ended_at,
            )
            self._session.add(summary)
            session.summary = summary
        else:
            summary.course_id = session.course_id
            summary.subject_id = session.subject_id
            summary.teacher_id = session.teacher_id
            summary.class_name = session.course.name if session.course else ""
            summary.class_code = session.course.code if session.course else ""
            summary.subject_name = session.subject.name if session.subject else ""
            summary.teacher_name = (
                f"{teacher_user.first_name} {teacher_user.last_name}"
                if teacher_user
                else ""
            )
            summary.expected_count = session.expected_count
            summary.present_count = session.present_count
            summary.absent_count = absent_count
            summary.late_count = late_count
            summary.attendance_percentage = attendance_percentage
            summary.started_at = session.started_at
            summary.ended_at = session.ended_at

        self._session.flush()
        return summary

    def _generate_session_code(self) -> str:
        for _ in range(10):
            code = f"ATD-{secrets.token_hex(3).upper()}"
            exists = self._session.scalar(
                select(AttendanceSession.id).where(AttendanceSession.session_code == code)
            )
            if not exists:
                return code
        raise ValueError("Could not generate unique session code")

    def _add_event(
        self,
        session_id: UUID,
        event_type: SessionEventType,
        title: str,
        description: str,
        *,
        student_name: str | None = None,
    ) -> None:
        self._session.add(
            SessionEvent(
                session_id=session_id,
                event_type=event_type,
                title=title,
                description=description,
                student_name=student_name,
            )
        )

    def _compute_timer(self, session: AttendanceSession) -> dict:
        now = datetime.now(UTC)
        total_seconds = session.duration_minutes * 60
        elapsed = 0
        remaining = total_seconds

        if session.started_at:
            started_at = as_utc(session.started_at)
            end_reference = as_utc(session.ended_at) if session.ended_at else now
            if session.status == AttendanceSessionStatus.PAUSED and session.paused_at:
                end_reference = as_utc(session.paused_at)
            elapsed = int((end_reference - started_at).total_seconds())
            elapsed -= session.total_paused_seconds
            elapsed = max(0, elapsed)
            remaining = max(0, total_seconds - elapsed)

        return {
            "elapsed_seconds": elapsed,
            "remaining_seconds": remaining,
            "total_seconds": total_seconds,
            "is_expired": remaining <= 0 and session.status == AttendanceSessionStatus.ACTIVE,
        }

    def _simulated_method(self, configured: VerificationMethod) -> VerificationMethod:
        if configured == VerificationMethod.MANUAL:
            return VerificationMethod.MANUAL
        if configured == VerificationMethod.BLUETOOTH:
            return VerificationMethod.BLUETOOTH
        if configured == VerificationMethod.FACE:
            return VerificationMethod.FACE
        return VerificationMethod.MANUAL

    @staticmethod
    def _build_session_join_url(frontend_url: str, session_code: str) -> str:
        return f"{frontend_url.rstrip('/')}/session/{session_code}"
