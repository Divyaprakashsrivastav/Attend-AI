"""Attendance live + join endpoints (role-aware)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.api.deps import CurrentUser, DbSession, get_request_meta
from app.application.services.attendance_service import AttendanceService
from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.schemas.attendance import (
    AttendanceRiskItemResponse,
    AttendanceRiskResponse,
    AttendanceStatusResponse,
    AttendanceVerifyRequest,
    JoinSessionRequest,
    JoinableSessionResponse,
    LiveAttendanceResponse,
    SessionDetailResponse,
)
from app.schemas.attendance_mappers import session_to_detail

router = APIRouter(prefix="/attendance", tags=["attendance"])


def get_attendance_service(db: DbSession) -> AttendanceService:
    return AttendanceService(SqlAlchemyAttendanceRepository(db))


AttendanceServiceDep = Depends(get_attendance_service)


@router.get("/live", response_model=LiveAttendanceResponse)
def get_live_attendance(
    current_user: CurrentUser,
    db: DbSession,
    service: AttendanceService = AttendanceServiceDep,
) -> LiveAttendanceResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        payload = service.get_live(current_user)
        detail = None
        if payload.get("detail"):
            detail = session_to_detail(repo, payload["detail"])
        joinable = [
            JoinableSessionResponse(**item) for item in payload.get("joinable", [])
        ]
        return LiveAttendanceResponse(detail=detail, joinable=joinable)
    except AppError as exc:
        code = status.HTTP_403_FORBIDDEN
        if isinstance(exc, NotFoundError):
            code = status.HTTP_404_NOT_FOUND
        raise HTTPException(status_code=code, detail=exc.message) from exc


@router.post("/join", response_model=SessionDetailResponse)
def join_attendance_session(
    body: JoinSessionRequest,
    request: Request,
    current_user: CurrentUser,
    db: DbSession,
    service: AttendanceService = AttendanceServiceDep,
) -> SessionDetailResponse:
    repo = SqlAlchemyAttendanceRepository(db)
    try:
        user_agent, ip_address = get_request_meta(request)
        session, _record = service.join_session(
            current_user,
            body.session_id,
            device_fingerprint=body.device_fingerprint,
            browser=body.browser,
            operating_system=body.operating_system,
            user_agent=user_agent,
            ip_address=ip_address,
            gps_latitude=body.gps_latitude,
            gps_longitude=body.gps_longitude,
        )
        if not session:
            raise NotFoundError("Session not found")
        loaded = repo.get_session_by_id(session.id)
        if not loaded:
            raise NotFoundError("Session not found")
        return session_to_detail(repo, loaded)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except ConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.post("/verify", response_model=AttendanceRiskItemResponse)
def verify_attendance_submission(
    body: AttendanceVerifyRequest,
    request: Request,
    current_user: CurrentUser,
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceRiskItemResponse:
    try:
        user_agent, ip_address = get_request_meta(request)
        payload = service.verify_attendance(
            current_user,
            body.attendance_id,
            device_fingerprint=body.device_fingerprint,
            browser=body.browser,
            operating_system=body.operating_system,
            user_agent=user_agent,
            ip_address=ip_address,
            gps_latitude=body.gps_latitude,
            gps_longitude=body.gps_longitude,
        )
        return AttendanceRiskItemResponse(**payload)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/risk", response_model=AttendanceRiskResponse)
def get_attendance_risk(
    current_user: CurrentUser,
    session_id: UUID | None = Query(default=None, alias="session_id"),
    attendance_id: UUID | None = Query(default=None, alias="attendance_id"),
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceRiskResponse:
    try:
        payload = service.get_risk(
            current_user,
            session_id=session_id,
            attendance_id=attendance_id,
        )
        return AttendanceRiskResponse(**payload)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.get("/status", response_model=AttendanceStatusResponse)
def get_attendance_status(
    current_user: CurrentUser,
    session_id: UUID = Query(alias="session_id"),
    service: AttendanceService = AttendanceServiceDep,
) -> AttendanceStatusResponse:
    try:
        payload = service.get_student_status(current_user, session_id)
        return AttendanceStatusResponse(**payload)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except AppError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc
