"""Notification API schemas."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class NotificationResponse(BaseModel):
    id: UUID
    title: str
    message: str
    type: str
    isRead: bool
    createdAt: datetime
    updatedAt: datetime


class NotificationListResponse(BaseModel):
    unreadCount: int
    items: list[NotificationResponse]


class SendNotificationRequest(BaseModel):
    course_id: UUID
    title: str = Field(min_length=1, max_length=255)
    message: str = Field(min_length=1)
    type: str = Field(default="ANNOUNCEMENT", max_length=20)


class SendNotificationResponse(BaseModel):
    recipientCount: int
    unreadCount: int


class MarkNotificationsReadRequest(BaseModel):
    notificationIds: list[UUID] = Field(default_factory=list)
    markAll: bool = False


class MarkNotificationsReadResponse(BaseModel):
    unreadCount: int
    notificationIds: list[UUID] = Field(default_factory=list)


class DeleteNotificationResponse(BaseModel):
    unreadCount: int
    deletedId: UUID
