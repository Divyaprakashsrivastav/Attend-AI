"""Bluetooth attendance eligibility endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession, SettingsDep
from app.application.services.bluetooth_service import BluetoothAttendanceService
from app.core.exceptions import AppError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.bluetooth_repository import SqlAlchemyBluetoothRepository
from app.schemas.bluetooth import (
    BluetoothDetectionReportRequest,
    BluetoothVerificationRequest,
    BluetoothSessionStartRequest,
    BluetoothSessionStopRequest,
    BluetoothStudentStatusResponse,
    BluetoothTeacherStatusResponse,
)

router = APIRouter(prefix="/attendance/bluetooth", tags=["attendance-bluetooth"])


def get_bluetooth_service(
    db: DbSession,
    settings: SettingsDep,
) -> BluetoothAttendanceService:
    return BluetoothAttendanceService(SqlAlchemyBluetoothRepository(db), settings)


BluetoothServiceDep = Depends(get_bluetooth_service)


def _handle_error(exc: AppError) -> HTTPException:
    if isinstance(exc, NotFoundError):
        code = status.HTTP_404_NOT_FOUND
    elif isinstance(exc, ForbiddenError):
        code = status.HTTP_403_FORBIDDEN
    elif isinstance(exc, ValidationError):
        code = status.HTTP_400_BAD_REQUEST
    else:
        code = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=code, detail=exc.message)


@router.get("/teacher", response_model=BluetoothTeacherStatusResponse)
def get_teacher_bluetooth_status(
    current_user: CurrentUser,
    session_id: UUID | None = Query(default=None, alias="session_id"),
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothTeacherStatusResponse:
    try:
        payload = service.get_teacher_status(current_user, session_id)
        return BluetoothTeacherStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/start", response_model=BluetoothTeacherStatusResponse)
def start_bluetooth_session(
    body: BluetoothSessionStartRequest,
    current_user: CurrentUser,
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothTeacherStatusResponse:
    try:
        payload = service.start_session(
            current_user,
            session_id=body.session_id,
            beacon_name=body.beacon_name,
            rssi_threshold=body.rssi_threshold,
            tx_power=body.tx_power,
            range_meters=body.range_meters,
        )
        return BluetoothTeacherStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/stop", response_model=BluetoothTeacherStatusResponse)
def stop_bluetooth_session(
    body: BluetoothSessionStopRequest,
    current_user: CurrentUser,
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothTeacherStatusResponse:
    try:
        payload = service.stop_session(current_user, session_id=body.session_id)
        return BluetoothTeacherStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/student", response_model=BluetoothStudentStatusResponse)
def get_student_bluetooth_status(
    current_user: CurrentUser,
    session_id: UUID = Query(alias="session_id"),
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothStudentStatusResponse:
    try:
        payload = service.get_student_status(current_user, session_id=session_id)
        return BluetoothStudentStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/detect", response_model=BluetoothStudentStatusResponse)
def report_bluetooth_detection(
    body: BluetoothDetectionReportRequest,
    current_user: CurrentUser,
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothStudentStatusResponse:
    try:
        payload = service.report_detection(
            current_user,
            session_id=body.session_id,
            device_name=body.device_name,
            device_identifier=body.device_identifier,
            rssi=body.rssi,
            tx_power=body.tx_power,
            estimated_distance_meters=body.estimated_distance_meters,
            detected_at=body.detected_at,
            payload=body.payload,
        )
        return BluetoothStudentStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/status", response_model=BluetoothStudentStatusResponse)
def get_bluetooth_verification_status(
    current_user: CurrentUser,
    session_id: UUID = Query(alias="session_id"),
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothStudentStatusResponse:
    try:
        payload = service.get_student_status(current_user, session_id=session_id)
        return BluetoothStudentStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/verify", response_model=BluetoothStudentStatusResponse)
def verify_bluetooth_detection(
    body: BluetoothVerificationRequest,
    current_user: CurrentUser,
    service: BluetoothAttendanceService = BluetoothServiceDep,
) -> BluetoothStudentStatusResponse:
    try:
        payload = service.report_detection(
            current_user,
            session_id=body.session_id,
            device_name=body.device_name,
            device_identifier=body.device_identifier,
            rssi=body.rssi,
            tx_power=body.tx_power,
            estimated_distance_meters=body.estimated_distance_meters,
            detected_at=body.detected_at,
            payload=body.payload,
        )
        return BluetoothStudentStatusResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc
