"""Import all ORM models for Alembic autogenerate."""

from app.infrastructure.database.base import Base
from app.infrastructure.database.models.assignment import Assignment
from app.infrastructure.database.models.assignment_analysis import AssignmentAnalysis
from app.infrastructure.database.models.assignment_submission import AssignmentSubmission
from app.infrastructure.database.models.attendance_record import AttendanceRecord
from app.infrastructure.database.models.attendance_session import AttendanceSession
from app.infrastructure.database.models.attendance_summary import AttendanceSummary
from app.infrastructure.database.models.attendance_verification import AttendanceVerification
from app.infrastructure.database.models.bluetooth_detection import BluetoothDetection
from app.infrastructure.database.models.bluetooth_session import BluetoothSession
from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.institution import Institution
from app.infrastructure.database.models.notification import Notification
from app.infrastructure.database.models.password_reset_token import PasswordResetToken
from app.infrastructure.database.models.refresh_token import RefreshToken
from app.infrastructure.database.models.registered_device import RegisteredDevice
from app.infrastructure.database.models.role import Role
from app.infrastructure.database.models.session_event import SessionEvent
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.subject import Subject
from app.infrastructure.database.models.teacher import Teacher
from app.infrastructure.database.models.user import User
from app.infrastructure.database.models.user_role import UserRole

__all__ = [
    "Base",
    "Assignment",
    "AssignmentSubmission",
    "AssignmentAnalysis",
    "Institution",
    "Notification",
    "User",
    "Role",
    "UserRole",
    "RefreshToken",
    "PasswordResetToken",
    "Student",
    "Teacher",
    "RegisteredDevice",
    "Subject",
    "Course",
    "Enrollment",
    "AttendanceSession",
    "AttendanceRecord",
    "AttendanceSummary",
    "AttendanceVerification",
    "BluetoothSession",
    "BluetoothDetection",
    "SessionEvent",
]
