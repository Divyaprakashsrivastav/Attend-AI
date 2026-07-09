"""Notification orchestration service."""

from __future__ import annotations

from uuid import UUID

from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.notification_enums import NotificationType
from app.infrastructure.realtime.notification_runtime import notification_runtime
from app.infrastructure.repositories.notification_repository import (
    SqlAlchemyNotificationRepository,
)


class NotificationService:
    def __init__(self, repository: SqlAlchemyNotificationRepository) -> None:
        self._repo = repository

    def list_notifications(self, current_user: AuthUser) -> dict:
        return self._repo.build_snapshot(current_user.id)

    def send_to_course(
        self,
        current_user: AuthUser,
        *,
        course_id: UUID,
        title: str,
        message: str,
        notification_type: str,
    ) -> dict:
        teacher = self._require_teacher(current_user)
        return self.send_to_course_by_teacher_id(
            teacher_id=teacher.id,
            course_id=course_id,
            title=title,
            message=message,
            notification_type=notification_type,
        )

    def send_to_course_by_teacher_id(
        self,
        *,
        teacher_id: UUID,
        course_id: UUID,
        title: str,
        message: str,
        notification_type: str | NotificationType,
        commit: bool = True,
    ) -> dict:
        recipient_count, events = self._create_course_notifications(
            teacher_id=teacher_id,
            course_id=course_id,
            title=title,
            message=message,
            notification_type=notification_type,
        )
        if commit:
            self._repo.commit()
            notification_runtime.publish_many(events)
        return {
            "recipientCount": recipient_count,
            "unreadCount": 0,
        }

    def queue_course_notifications(
        self,
        *,
        teacher_id: UUID,
        course_id: UUID,
        title: str,
        message: str,
        notification_type: str | NotificationType,
    ) -> tuple[int, list[tuple[UUID, dict]]]:
        return self._create_course_notifications(
            teacher_id=teacher_id,
            course_id=course_id,
            title=title,
            message=message,
            notification_type=notification_type,
        )

    def _create_course_notifications(
        self,
        *,
        teacher_id: UUID,
        course_id: UUID,
        title: str,
        message: str,
        notification_type: str | NotificationType,
    ) -> tuple[int, list[tuple[UUID, dict]]]:
        course = self._repo.get_course_for_teacher(course_id, teacher_id)
        if not course:
            raise NotFoundError("Class not found")

        type_value = self._parse_type(notification_type)
        recipients = self._repo.list_course_student_users(course_id)
        events: list[tuple[UUID, dict]] = []

        for user in recipients:
            notification = self._repo.create_notification(
                user_id=user.id,
                title=title.strip(),
                message=message.strip(),
                notification_type=type_value,
            )
            unread_count = self._repo.count_unread(user.id)
            events.append(
                (
                    user.id,
                    {
                        "event": "notification.created",
                        "notification": self._repo.serialize(notification),
                        "unreadCount": unread_count,
                    },
                )
            )
        return len(recipients), events

    def mark_read(
        self,
        current_user: AuthUser,
        *,
        notification_ids: list[UUID],
        mark_all: bool,
    ) -> dict:
        if not notification_ids and not mark_all:
            raise ValidationError("notificationIds or markAll is required")
        notifications = self._repo.mark_read(
            current_user.id,
            notification_ids=notification_ids,
            mark_all=mark_all,
        )
        self._repo.commit()
        unread_count = self._repo.count_unread(current_user.id)
        notification_runtime.publish(
            current_user.id,
            {
                "event": "notification.read",
                "notificationIds": [str(item.id) for item in notifications],
                "unreadCount": unread_count,
            },
        )
        return {
            "unreadCount": unread_count,
            "notificationIds": [item.id for item in notifications],
        }

    def delete_notification(self, current_user: AuthUser, notification_id: UUID) -> dict:
        deleted = self._repo.delete_notification(current_user.id, notification_id)
        if not deleted:
            raise NotFoundError("Notification not found")
        self._repo.commit()
        unread_count = self._repo.count_unread(current_user.id)
        notification_runtime.publish(
            current_user.id,
            {
                "event": "notification.deleted",
                "deletedId": str(notification_id),
                "unreadCount": unread_count,
            },
        )
        return {"unreadCount": unread_count, "deletedId": notification_id}

    def _require_teacher(self, current_user: AuthUser):
        if "teacher" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Teacher access required")
        teacher = self._repo.get_teacher_by_user_id(current_user.id)
        if not teacher:
            raise NotFoundError("Teacher profile not found")
        return teacher

    @staticmethod
    def _parse_type(value: str | NotificationType) -> NotificationType:
        if isinstance(value, NotificationType):
            return value
        try:
            return NotificationType(value.upper().strip())
        except ValueError as exc:
            raise ValidationError("Invalid notification type") from exc
