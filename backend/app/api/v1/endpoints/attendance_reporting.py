"""Attendance reporting, analytics, and export endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.api.deps import CurrentUser, DbSession
from app.application.reporting.attendance_exports import (
    build_attendance_excel_xml,
    build_attendance_pdf,
)
from app.application.services.attendance_service import AttendanceService
from app.core.exceptions import AppError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.schemas.attendance import (
    AttendanceAnalyticsResponse,
    AttendanceHistoryResponse,
    AttendanceSessionReportResponse,
    StudentAttendanceResponse,
)

router = APIRouter(prefix="/attendance", tags=["attendance"])


def get_attendance_service(db: DbSession) -> AttendanceService:
    return AttendanceService(SqlAlchemyAttendanceRepository(db))


AttendanceServiceDep = Depends(get_attendance_service)


@router.get("/history", response_model=AttendanceHistoryResponse)
def get_attendance_history(
    current_user: CurrentUser,
    search: str | None = Query(default=None),
    class_id: UUID | None = Query(default=None, alias="classId"),
    subject_id: UUID | None = Query(default=None, alias="subjectId"),
    student_id: UUID | None = Query(default=None, alias="studentId"),
    date_from: str | None = Query(default=None, alias="dateFrom"),
    date_to: str | None = Query(default=None, alias="dateTo"),
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceHistoryResponse:
    try:
        payload = service.get_history(
            current_user,
            search=search,
            class_id=class_id,
            subject_id=subject_id,
            student_id=student_id,
            date_from=date_from,
            date_to=date_to,
        )
        return AttendanceHistoryResponse(**payload)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/report/{session_id}", response_model=AttendanceSessionReportResponse)
def get_attendance_report(
    session_id: UUID,
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceSessionReportResponse:
    try:
        return AttendanceSessionReportResponse(
            **service.get_session_report(current_user, session_id)
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/student", response_model=StudentAttendanceResponse)
def get_student_attendance(
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> StudentAttendanceResponse:
    try:
        return StudentAttendanceResponse(**service.get_student_attendance(current_user))
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/analytics", response_model=AttendanceAnalyticsResponse)
def get_attendance_analytics(
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceAnalyticsResponse:
    try:
        return AttendanceAnalyticsResponse(**service.get_analytics(current_user))
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/export/pdf")
def export_attendance_pdf(
    current_user: CurrentUser,
    session_id: UUID | None = Query(default=None, alias="sessionId"),
    search: str | None = Query(default=None),
    class_id: UUID | None = Query(default=None, alias="classId"),
    subject_id: UUID | None = Query(default=None, alias="subjectId"),
    student_id: UUID | None = Query(default=None, alias="studentId"),
    date_from: str | None = Query(default=None, alias="dateFrom"),
    date_to: str | None = Query(default=None, alias="dateTo"),
    service: AttendanceService = AttendanceServiceDep,
) -> Response:
    try:
        if session_id:
            report = service.get_session_report(current_user, session_id)
            title = f'AttendAI Session Report - {report["summary"]["class_name"]}'
            lines = _report_lines(report["summary"], report["records"])
        else:
            history = service.get_history(
                current_user,
                search=search,
                class_id=class_id,
                subject_id=subject_id,
                student_id=student_id,
                date_from=date_from,
                date_to=date_to,
            )
            title = "AttendAI Attendance History"
            lines = _history_lines(history["items"], history["stats"])
        payload = build_attendance_pdf(title, lines)
        return Response(
            content=payload,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="attendance-report.pdf"'},
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/export/excel")
def export_attendance_excel(
    current_user: CurrentUser,
    session_id: UUID | None = Query(default=None, alias="sessionId"),
    search: str | None = Query(default=None),
    class_id: UUID | None = Query(default=None, alias="classId"),
    subject_id: UUID | None = Query(default=None, alias="subjectId"),
    student_id: UUID | None = Query(default=None, alias="studentId"),
    date_from: str | None = Query(default=None, alias="dateFrom"),
    date_to: str | None = Query(default=None, alias="dateTo"),
    service: AttendanceService = AttendanceServiceDep,
) -> Response:
    try:
        if session_id:
            report = service.get_session_report(current_user, session_id)
            title = f'AttendAI Session Report - {report["summary"]["class_name"]}'
            rows = report["records"]
        else:
            history = service.get_history(
                current_user,
                search=search,
                class_id=class_id,
                subject_id=subject_id,
                student_id=student_id,
                date_from=date_from,
                date_to=date_to,
            )
            title = "AttendAI Attendance History"
            rows = history["items"]
        payload = build_attendance_excel_xml(title, rows)
        return Response(
            content=payload,
            media_type="application/vnd.ms-excel",
            headers={"Content-Disposition": 'attachment; filename="attendance-report.xls"'},
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except (ForbiddenError, AppError) as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


def _history_lines(items: list[dict], stats: dict) -> list[str]:
    lines = [
        f'Records: {len(items)}',
        (
            f'Present: {stats["present"]} | Absent: {stats["absent"]} | '
            f'Late: {stats["late"]} | Proxy: {stats["proxy_suspicion"]}'
        ),
        "",
    ]
    for item in items[:150]:
        lines.append(
            f'{item["session_date"]} {item["session_time"]} | {item["student_name"]} '
            f'({item["roll_number"]}) | {item["class_code"]} | '
            f'{item["status"].upper()} | {item.get("verification_method") or "NONE"}'
        )
    return lines


def _report_lines(summary: dict, rows: list[dict]) -> list[str]:
    lines = [
        f'Session Code: {summary["session_code"]}',
        f'Class: {summary["class_name"]} ({summary["class_code"]})',
        f'Subject: {summary["subject_name"]}',
        f'Teacher: {summary["teacher_name"]}',
        (
            f'Attendance: {summary["present_count"]}/{summary["expected_count"]} '
            f'({summary["attendance_percentage"]}%)'
        ),
        "",
    ]
    for row in rows[:200]:
        lines.append(
            f'{row["student_name"]} ({row["roll_number"]}) | {row["status"].upper()} | '
            f'Join: {row["join_time"].isoformat() if row.get("join_time") else "-"} | '
            f'Risk: {row["proxy_score"] if row.get("proxy_score") is not None else "-"}'
        )
    return lines
