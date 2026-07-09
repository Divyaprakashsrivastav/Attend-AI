"""Notification REST endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.application.services.notification_service import NotificationService
from app.core.exceptions import AppError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.notification_repository import (
    SqlAlchemyNotificationRepository,
)
from app.schemas.notifications import (
    DeleteNotificationResponse,
    MarkNotificationsReadRequest,
    MarkNotificationsReadResponse,
    NotificationListResponse,
    SendNotificationRequest,
    SendNotificationResponse,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


def get_notification_service(db: DbSession) -> NotificationService:
    return NotificationService(SqlAlchemyNotificationRepository(db))


NotificationServiceDep = Depends(get_notification_service)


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


@router.post("/send", response_model=SendNotificationResponse)
def send_notification(
    body: SendNotificationRequest,
    current_user: CurrentUser,
    service: NotificationService = NotificationServiceDep,
) -> SendNotificationResponse:
    try:
        return SendNotificationResponse(
            **service.send_to_course(
                current_user,
                course_id=body.course_id,
                title=body.title,
                message=body.message,
                notification_type=body.type,
            )
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("", response_model=NotificationListResponse)
def list_notifications(
    current_user: CurrentUser,
    service: NotificationService = NotificationServiceDep,
) -> NotificationListResponse:
    try:
        return NotificationListResponse(**service.list_notifications(current_user))
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.patch("/read", response_model=MarkNotificationsReadResponse)
def mark_notifications_read(
    body: MarkNotificationsReadRequest,
    current_user: CurrentUser,
    service: NotificationService = NotificationServiceDep,
) -> MarkNotificationsReadResponse:
    try:
        return MarkNotificationsReadResponse(
            **service.mark_read(
                current_user,
                notification_ids=body.notificationIds,
                mark_all=body.markAll,
            )
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.delete("/{notification_id}", response_model=DeleteNotificationResponse)
def delete_notification(
    notification_id: UUID,
    current_user: CurrentUser,
    service: NotificationService = NotificationServiceDep,
) -> DeleteNotificationResponse:
    try:
        return DeleteNotificationResponse(
            **service.delete_notification(current_user, notification_id)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc
