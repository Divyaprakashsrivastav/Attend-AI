"""Attendance session REST endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import CurrentUser, DbSession, SettingsDep
from app.application.services.attendance_service import AttendanceService
from app.application.services.notification_service import NotificationService
from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.core.logging import get_logger
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.infrastructure.repositories.notification_repository import SqlAlchemyNotificationRepository
from app.schemas.attendance import (
    JoinableSessionResponse,
    SessionCatalogResponse,
    SessionDetailResponse,
    SessionHistoryResponse,
    SessionIdRequest,
    SessionLookupResponse,
    StartSessionRequest,
)
from app.schemas.attendance_mappers import (
    session_to_detail,
    session_to_history_item,
)

router = APIRouter(prefix="/attendance/session", tags=["attendance"])

logger = get_logger(__name__)


def get_attendance_service(db: DbSession, settings: SettingsDep) -> AttendanceService:
    return AttendanceService(
        SqlAlchemyAttendanceRepository(db),
        notification_service=NotificationService(SqlAlchemyNotificationRepository(db)),
        settings=settings,
    )


AttendanceServiceDep = Depends(get_attendance_service)


@router.get("/catalog", response_model=SessionCatalogResponse)
def get_session_catalog(
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionCatalogResponse:
    try:
        catalog = service.get_catalog(current_user)
        return SessionCatalogResponse(**catalog)
    except (ForbiddenError, NotFoundError) as exc:
        code = status.HTTP_403_FORBIDDEN if isinstance(exc, ForbiddenError) else status.HTTP_404_NOT_FOUND
        raise HTTPException(status_code=code, detail=exc.message) from exc


@router.post("/start", response_model=SessionDetailResponse)
def start_session(
    body: StartSessionRequest,
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.start_session(
            current_user,
            course_id=body.course_id,
            subject_id=body.subject_id,
            duration_minutes=body.duration_minutes,
            verification_method=body.verification_method,
        )
        return session_to_detail(
            repo,
            session,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except ConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.post("/end", response_model=SessionDetailResponse)
def end_session(
    body: SessionIdRequest,
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.end_session(current_user, body.session_id)
        return session_to_detail(
            repo,
            session,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc


@router.post("/pause", response_model=SessionDetailResponse)
def pause_session(
    body: SessionIdRequest,
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.pause_session(current_user, body.session_id)
        return session_to_detail(
            repo,
            session,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc


@router.post("/resume", response_model=SessionDetailResponse)
def resume_session(
    body: SessionIdRequest,
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.resume_session(current_user, body.session_id)
        return session_to_detail(
            repo,
            session,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc


@router.get("/active", response_model=SessionDetailResponse | None)
def get_active_session(
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse | None:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.get_active_session(current_user)
        if not session:
            return None
        loaded = repo.get_session_by_id(session.id)
        if not loaded:
            return None
        return session_to_detail(
            repo,
            loaded,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/student-active", response_model=JoinableSessionResponse | None)
def get_student_active_session(
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> JoinableSessionResponse | None:
    try:
        payload = service.get_student_active(current_user)
        if not payload:
            return None
        return JoinableSessionResponse(**payload)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/history", response_model=SessionHistoryResponse)
def get_session_history(
    current_user: CurrentUser,
    db: DbSession,
    search: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    service: AttendanceService = AttendanceServiceDep,
) -> SessionHistoryResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        sessions = service.list_history(current_user, search=search, status=status_filter)
        items = [session_to_history_item(repo, s) for s in sessions]
        return SessionHistoryResponse(items=items, total=len(items))
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/{session_code}", response_model=SessionLookupResponse)
def get_session_by_code(
    session_code: str,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionLookupResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.get_scannable_session(session_code)
        return SessionLookupResponse(
            session=session_to_detail(
                repo,
                session,
                frontend_url=settings.attendance_public_url,
                include_qr=True,
            ).session
        )
    except SQLAlchemyError as exc:
        logger.exception(
            "Database error during session lookup session_code=%s",
            session_code,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify attendance session.",
        ) from exc
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/detail/{session_id}", response_model=SessionDetailResponse)
def get_session_detail(
    session_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
    settings: SettingsDep,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        session = service.get_session(current_user, session_id)
        return session_to_detail(
            repo,
            session,
            frontend_url=settings.attendance_public_url,
            include_qr=True,
        )
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc
