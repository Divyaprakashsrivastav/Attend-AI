"""Face verification and attendance marking endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.deps import CurrentUser, DbSession, SettingsDep, get_request_meta
from app.application.services.face_attendance_service import FaceAttendanceService
from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository
from app.infrastructure.repositories.bluetooth_repository import SqlAlchemyBluetoothRepository
from app.schemas.attendance import (
    AttendanceMarkRequest,
    AttendanceMarkResponse,
    FaceVerificationResponse,
    FaceVerificationRequest,
)

router = APIRouter(prefix="/attendance", tags=["attendance"])


def get_face_attendance_service(
    db: DbSession,
    settings: SettingsDep,
) -> FaceAttendanceService:
    return FaceAttendanceService(
        SqlAlchemyAttendanceRepository(db),
        SqlAlchemyBluetoothRepository(db),
        settings,
    )


FaceAttendanceServiceDep = Depends(get_face_attendance_service)


def _handle_error(exc: AppError) -> HTTPException:
    if isinstance(exc, ConflictError):
        code = status.HTTP_409_CONFLICT
    elif isinstance(exc, NotFoundError):
        code = status.HTTP_404_NOT_FOUND
    elif isinstance(exc, ForbiddenError):
        code = status.HTTP_403_FORBIDDEN
    elif isinstance(exc, ValidationError):
        code = status.HTTP_400_BAD_REQUEST
    else:
        code = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=code, detail=exc.message)


@router.post("/face/verify", response_model=FaceVerificationResponse)
@router.post("/verify-face", response_model=FaceVerificationResponse)
def verify_face(
    body: FaceVerificationRequest,
    current_user: CurrentUser,
    service: FaceAttendanceService = FaceAttendanceServiceDep,
) -> FaceVerificationResponse:
    try:
        payload = service.verify_face(
            current_user,
            session_id=body.session_id,
            provider=body.provider,
            face_count=body.face_count,
            detection_confidence=body.detection_confidence,
            brightness_score=body.brightness_score,
            face_area_ratio=body.face_area_ratio,
            frame_width=body.frame_width,
            frame_height=body.frame_height,
            captured_at=body.captured_at,
            bounding_box=body.bounding_box.model_dump() if body.bounding_box else None,
            image_data_url=body.image_data_url,
        )
        return FaceVerificationResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/mark", response_model=AttendanceMarkResponse)
def mark_attendance(
    body: AttendanceMarkRequest,
    request: Request,
    current_user: CurrentUser,
    service: FaceAttendanceService = FaceAttendanceServiceDep,
) -> AttendanceMarkResponse:
    try:
        user_agent, ip_address = get_request_meta(request)
        payload = service.mark_attendance(
            current_user,
            session_id=body.session_id,
            verification_token=body.verification_token,
            provider=body.provider,
            face_count=body.face_count,
            detection_confidence=body.detection_confidence,
            brightness_score=body.brightness_score,
            face_area_ratio=body.face_area_ratio,
            frame_width=body.frame_width,
            frame_height=body.frame_height,
            captured_at=body.captured_at,
            bounding_box=body.bounding_box.model_dump() if body.bounding_box else None,
            image_data_url=body.image_data_url,
            device_fingerprint=body.device_fingerprint,
            browser=body.browser,
            operating_system=body.operating_system,
            user_agent=user_agent,
            ip_address=ip_address,
            gps_latitude=body.gps_latitude,
            gps_longitude=body.gps_longitude,
        )
        return AttendanceMarkResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc
