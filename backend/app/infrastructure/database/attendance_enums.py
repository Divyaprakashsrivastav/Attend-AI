"""Attendance-related enum types."""

import enum


class AttendanceSessionStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    CLOSED = "CLOSED"


class AttendanceRecordStatus(str, enum.Enum):
    PENDING = "PENDING"
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    FLAGGED = "FLAGGED"


class VerificationMethod(str, enum.Enum):
    BLUETOOTH = "BLUETOOTH"
    FACE = "FACE"
    BLUETOOTH_FACE = "BLUETOOTH_FACE"
    MANUAL = "MANUAL"
    NONE = "NONE"


class ProxyRiskStatus(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class BluetoothSessionStatus(str, enum.Enum):
    IDLE = "IDLE"
    ACTIVE = "ACTIVE"
    STOPPED = "STOPPED"


class BluetoothEligibilityStatus(str, enum.Enum):
    ELIGIBLE = "ELIGIBLE"
    NOT_ELIGIBLE = "NOT_ELIGIBLE"


class SessionEventType(str, enum.Enum):
    SESSION = "SESSION"
    CHECK_IN = "CHECK_IN"
    WARNING = "WARNING"
    SYSTEM = "SYSTEM"
    SESSION_STARTED = "SESSION_STARTED"
    STUDENT_JOINED = "STUDENT_JOINED"
    BLUETOOTH_DETECTED = "BLUETOOTH_DETECTED"
    FACE_VERIFIED = "FACE_VERIFIED"
    ATTENDANCE_MARKED = "ATTENDANCE_MARKED"
    SESSION_ENDED = "SESSION_ENDED"
    SESSION_PAUSED = "SESSION_PAUSED"
    SESSION_RESUMED = "SESSION_RESUMED"
