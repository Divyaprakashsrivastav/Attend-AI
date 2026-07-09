"""Notification-related enum types."""

import enum


class NotificationType(str, enum.Enum):
    ATTENDANCE = "ATTENDANCE"
    ASSIGNMENT = "ASSIGNMENT"
    REPORT = "REPORT"
    WARNING = "WARNING"
    ANNOUNCEMENT = "ANNOUNCEMENT"
