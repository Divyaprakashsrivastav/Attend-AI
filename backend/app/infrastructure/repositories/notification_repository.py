"""SQLAlchemy repository for in-app notifications."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.notification import Notification
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.teacher import Teacher
from app.infrastructure.database.models.user import User
from app.infrastructure.database.notification_enums import NotificationType


class SqlAlchemyNotificationRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_teacher_by_user_id(self, user_id: UUID) -> Teacher | None:
        return self._session.scalars(
            select(Teacher)
            .options(joinedload(Teacher.user))
            .where(Teacher.user_id == user_id)
        ).unique().one_or_none()

    def get_course_for_teacher(self, course_id: UUID, teacher_id: UUID) -> Course | None:
        return self._session.scalars(
            select(Course).where(Course.id == course_id, Course.teacher_id == teacher_id)
        ).one_or_none()

    def list_course_student_users(self, course_id: UUID) -> list[User]:
        stmt = (
            select(User)
            .join(Student, Student.user_id == User.id)
            .join(Enrollment, Enrollment.student_id == Student.id)
            .where(Enrollment.course_id == course_id)
            .order_by(User.first_name, User.last_name)
        )
        return list(self._session.scalars(stmt).unique().all())

    def create_notification(
        self,
        *,
        user_id: UUID,
        title: str,
        message: str,
        notification_type: NotificationType,
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notification_type,
            is_read=False,
        )
        self._session.add(notification)
        self._session.flush()
        return notification

    def list_user_notifications(
        self,
        user_id: UUID,
        *,
        limit: int = 50,
    ) -> list[Notification]:
        stmt = (
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        return list(self._session.scalars(stmt).all())

    def count_unread(self, user_id: UUID) -> int:
        return (
            self._session.scalar(
                select(func.count(Notification.id)).where(
                    Notification.user_id == user_id,
                    Notification.is_read.is_(False),
                )
            )
            or 0
        )

    def get_notification_for_user(
        self,
        notification_id: UUID,
        user_id: UUID,
    ) -> Notification | None:
        return self._session.scalars(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        ).one_or_none()

    def mark_read(
        self,
        user_id: UUID,
        *,
        notification_ids: list[UUID] | None = None,
        mark_all: bool = False,
    ) -> list[Notification]:
        if not mark_all and not notification_ids:
            return []

        stmt = select(Notification).where(Notification.user_id == user_id)
        if not mark_all and notification_ids:
            stmt = stmt.where(Notification.id.in_(notification_ids))

        notifications = list(self._session.scalars(stmt).all())
        for notification in notifications:
            notification.is_read = True
        self._session.flush()
        return notifications

    def delete_notification(self, user_id: UUID, notification_id: UUID) -> Notification | None:
        notification = self.get_notification_for_user(notification_id, user_id)
        if not notification:
            return None
        self._session.delete(notification)
        self._session.flush()
        return notification

    def serialize(self, notification: Notification) -> dict:
        return {
            "id": str(notification.id),
            "title": notification.title,
            "message": notification.message,
            "type": notification.type.value,
            "isRead": notification.is_read,
            "createdAt": notification.created_at,
            "updatedAt": notification.updated_at,
        }

    def build_snapshot(self, user_id: UUID, *, limit: int = 50) -> dict:
        items = self.list_user_notifications(user_id, limit=limit)
        return {
            "unreadCount": self.count_unread(user_id),
            "items": [self.serialize(item) for item in items],
        }

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()
