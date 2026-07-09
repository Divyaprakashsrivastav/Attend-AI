"""Attendance session serialization helpers."""

from app.infrastructure.database.models.attendance_session import AttendanceSession
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.schemas.attendance import (
    AttendanceRecordResponse,
    AttendanceSessionResponse,
    SessionDetailResponse,
    SessionEventResponse,
    SessionHistoryItem,
    SessionTimer,
)


def session_to_response(
    repo: SqlAlchemyAttendanceRepository,
    session: AttendanceSession,
    *,
    frontend_url: str | None = None,
    include_qr: bool = False,
) -> AttendanceSessionResponse:
    payload = repo.serialize_session(
        session,
        frontend_url=frontend_url,
        include_qr=include_qr,
    )
    return AttendanceSessionResponse(
        id=session.id,
        session_code=payload["session_code"],
        status=payload["status"],
        verification_method=payload["verification_method"],
        duration_minutes=payload["duration_minutes"],
        teacher_name=payload["teacher_name"],
        class_name=payload["class_name"],
        class_code=payload["class_code"],
        subject_name=payload["subject_name"],
        present_count=payload["present_count"],
        pending_count=payload["pending_count"],
        absent_count=payload["absent_count"],
        expected_count=payload["expected_count"],
        attendance_percentage=payload["attendance_percentage"],
        started_at=session.started_at,
        ended_at=session.ended_at,
        expires_at=session.expires_at,
        join_url=payload["join_url"],
        qr_svg=payload["qr_svg"],
        timer=SessionTimer(**payload["timer"]),
    )


def session_to_detail(
    repo: SqlAlchemyAttendanceRepository,
    session: AttendanceSession,
    *,
    frontend_url: str | None = None,
    include_qr: bool = False,
) -> SessionDetailResponse:
    return SessionDetailResponse(
        session=session_to_response(
            repo,
            session,
            frontend_url=frontend_url,
            include_qr=include_qr,
        ),
        records=[
            AttendanceRecordResponse(
                id=record.id,
                student_id=record.student_id,
                student_name=record.student_name,
                roll_number=record.roll_number,
                status=record.status.value,
                verification_method=(
                    record.verification_method.value if record.verification_method else None
                ),
                verified_at=record.verified_at,
                risk_score=record.verification.risk_score if record.verification else None,
                risk_confidence=(
                    record.verification.confidence if record.verification else None
                ),
                risk_status=(
                    record.verification.status.value if record.verification else None
                ),
                risk_reason=record.verification.reason if record.verification else None,
                risk_examples=((record.verification_payload or {}).get("risk") or {}).get(
                    "examples",
                    [],
                ),
            )
            for record in session.records
        ],
        events=[
            SessionEventResponse(
                id=event.id,
                event_type=event.event_type.value,
                title=event.title,
                description=event.description,
                student_name=event.student_name,
                timestamp=event.created_at,
            )
            for event in session.events
        ],
    )


def session_to_history_item(
    repo: SqlAlchemyAttendanceRepository,
    session: AttendanceSession,
) -> SessionHistoryItem:
    expected = session.expected_count or 1
    pct = round((session.present_count / expected) * 100)
    return SessionHistoryItem(
        id=session.id,
        session_code=session.session_code,
        status=session.status.value,
        verification_method=session.verification_method.value,
        class_name=session.course.name if session.course else "",
        subject_name=session.subject.name if session.subject else "",
        present_count=session.present_count,
        expected_count=session.expected_count,
        attendance_percentage=pct,
        started_at=session.started_at,
        ended_at=session.ended_at,
    )
