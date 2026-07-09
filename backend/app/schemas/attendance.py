"""Attendance session API schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class CourseOption(BaseModel):
    id: UUID
    code: str
    name: str
    section: str
    subject_id: UUID
    subject_name: str


class SubjectOption(BaseModel):
    id: UUID
    code: str
    name: str


class SessionCatalogResponse(BaseModel):
    courses: list[CourseOption]
    subjects: list[SubjectOption]


class StartSessionRequest(BaseModel):
    course_id: UUID
    subject_id: UUID
    duration_minutes: int = Field(ge=5, le=240)
    verification_method: str

    @field_validator("verification_method")
    @classmethod
    def normalize_method(cls, value: str) -> str:
        normalized = value.upper().replace(" ", "_")
        mapping = {
            "BLUETOOTH": "BLUETOOTH",
            "BLE": "BLUETOOTH",
            "FACE": "FACE",
            "FACE_RECOGNITION": "FACE",
            "MANUAL": "MANUAL",
            "BLUETOOTH_FACE": "BLUETOOTH_FACE",
            "BLUETOOTH+FACE": "BLUETOOTH_FACE",
        }
        if normalized not in mapping:
            raise ValueError("Invalid verification method")
        return mapping[normalized]


class SessionTimer(BaseModel):
    elapsed_seconds: int
    remaining_seconds: int
    total_seconds: int
    is_expired: bool


class SessionEventResponse(BaseModel):
    id: UUID
    event_type: str
    title: str
    description: str
    student_name: str | None = None
    timestamp: datetime | None = None


class AttendanceRecordResponse(BaseModel):
    id: UUID
    student_id: UUID
    student_name: str
    roll_number: str
    status: str
    verification_method: str | None = None
    verified_at: datetime | None = None
    risk_score: int | None = None
    risk_confidence: int | None = None
    risk_status: str | None = None
    risk_reason: str | None = None
    risk_examples: list[str] = Field(default_factory=list)


class AttendanceSessionResponse(BaseModel):
    id: UUID
    session_code: str
    status: str
    verification_method: str
    duration_minutes: int
    teacher_name: str
    class_name: str
    class_code: str
    subject_name: str
    present_count: int
    pending_count: int
    absent_count: int
    expected_count: int
    attendance_percentage: int
    started_at: datetime | None = None
    ended_at: datetime | None = None
    expires_at: datetime | None = None
    join_url: str | None = None
    qr_svg: str | None = None
    timer: SessionTimer


class SessionDetailResponse(BaseModel):
    session: AttendanceSessionResponse
    records: list[AttendanceRecordResponse]
    events: list[SessionEventResponse]


class SessionLookupResponse(BaseModel):
    session: AttendanceSessionResponse


class SessionHistoryItem(BaseModel):
    id: UUID
    session_code: str
    status: str
    verification_method: str
    class_name: str
    subject_name: str
    present_count: int
    expected_count: int
    attendance_percentage: int
    started_at: datetime | None = None
    ended_at: datetime | None = None


class SessionHistoryResponse(BaseModel):
    items: list[SessionHistoryItem]
    total: int


class SessionIdRequest(BaseModel):
    session_id: UUID


class JoinSessionRequest(BaseModel):
    session_id: UUID
    device_fingerprint: str | None = Field(default=None, min_length=16, max_length=128)
    browser: str | None = Field(default=None, max_length=100)
    operating_system: str | None = Field(default=None, max_length=100)
    gps_latitude: float | None = Field(default=None, ge=-90, le=90)
    gps_longitude: float | None = Field(default=None, ge=-180, le=180)


class AttendanceVerifyRequest(BaseModel):
    attendance_id: UUID
    device_fingerprint: str | None = Field(default=None, min_length=16, max_length=128)
    browser: str | None = Field(default=None, max_length=100)
    operating_system: str | None = Field(default=None, max_length=100)
    gps_latitude: float | None = Field(default=None, ge=-90, le=90)
    gps_longitude: float | None = Field(default=None, ge=-180, le=180)


class FaceBoundingBoxRequest(BaseModel):
    x: float = Field(ge=0)
    y: float = Field(ge=0)
    width: float = Field(gt=0)
    height: float = Field(gt=0)


class FaceVerificationRequest(BaseModel):
    session_id: UUID
    provider: str = Field(min_length=2, max_length=50)
    face_count: int = Field(ge=0, le=10)
    image_data_url: str = Field(min_length=64)
    detection_confidence: float | None = Field(default=None, ge=0, le=1)
    brightness_score: float | None = Field(default=None, ge=0, le=255)
    face_area_ratio: float | None = Field(default=None, ge=0, le=1)
    frame_width: int | None = Field(default=None, gt=0, le=10000)
    frame_height: int | None = Field(default=None, gt=0, le=10000)
    captured_at: datetime | None = None
    bounding_box: FaceBoundingBoxRequest | None = None
    device_fingerprint: str | None = Field(default=None, min_length=16, max_length=128)
    browser: str | None = Field(default=None, max_length=100)
    operating_system: str | None = Field(default=None, max_length=100)
    gps_latitude: float | None = Field(default=None, ge=-90, le=90)
    gps_longitude: float | None = Field(default=None, ge=-180, le=180)

    @field_validator("provider")
    @classmethod
    def normalize_provider(cls, value: str) -> str:
        return value.strip().upper().replace(" ", "_")


class AttendanceMarkRequest(FaceVerificationRequest):
    verification_token: str = Field(min_length=32, max_length=512)


class FaceVerificationResponse(BaseModel):
    session_id: UUID
    session_code: str
    verified: bool
    status: str
    message: str
    provider: str
    bluetooth_verified: bool
    verification_token: str | None = None
    verification_expires_at: datetime | None = None
    face_count: int
    detection_confidence: float | None = None
    brightness_score: float | None = None
    face_area_ratio: float | None = None
    similarity_score: float | None = None
    similarity_threshold: float | None = None


class AttendanceMarkResponse(BaseModel):
    attendance_id: UUID
    session_id: UUID
    session_code: str
    student_id: UUID
    student_name: str
    teacher_id: UUID
    teacher_name: str
    class_id: UUID
    class_name: str
    subject_name: str
    status: str
    marked_at: datetime
    verification_method: str
    bluetooth_verified: bool
    face_verified: bool
    date: str
    time: str


class JoinableSessionResponse(BaseModel):
    session_id: UUID
    session_code: str
    class_name: str
    class_code: str
    subject_name: str
    teacher_name: str
    status: str
    verification_method: str
    duration_minutes: int
    joined: bool
    my_status: str | None = None
    joined_at: datetime | None = None
    timer: SessionTimer


class AttendanceStatusResponse(BaseModel):
    session_id: UUID
    session_code: str
    status: str
    joined: bool
    can_join: bool
    my_status: str | None = None
    verification_method: str | None = None
    joined_at: datetime | None = None
    timer: SessionTimer | None = None


class AttendanceRiskItemResponse(BaseModel):
    verification_id: UUID
    attendance_id: UUID
    student_id: UUID
    student_name: str
    roll_number: str
    risk_score: int
    confidence: int
    reason: str
    status: str
    created_at: datetime | None = None
    examples: list[str] = Field(default_factory=list)


class AttendanceRiskResponse(BaseModel):
    session_id: UUID
    attendance_id: UUID | None = None
    average_risk_score: int
    highest_risk_score: int
    total_verifications: int
    low_count: int
    medium_count: int
    high_count: int
    critical_count: int
    items: list[AttendanceRiskItemResponse] = Field(default_factory=list)


class AttendanceFilterOption(BaseModel):
    id: str
    label: str
    secondary: str | None = None


class AttendanceReportRecordResponse(BaseModel):
    id: UUID
    session_id: UUID
    student_id: UUID
    student_name: str
    roll_number: str
    photo_url: str | None = None
    class_id: UUID
    class_name: str
    class_code: str
    subject_id: UUID
    subject_name: str
    teacher_id: UUID
    teacher_name: str
    status: str
    join_time: datetime | None = None
    verification_method: str | None = None
    created_at: datetime
    session_date: str
    session_time: str
    proxy_score: int | None = None
    room: str | None = None


class AttendanceSessionTimelineResponse(BaseModel):
    id: UUID
    class_id: UUID
    class_name: str
    class_code: str
    subject_name: str
    date: str
    start_time: str
    end_time: str
    room: str | None = None
    present: int
    absent: int
    late: int
    proxy_flags: int
    total_students: int
    attendance_rate: int


class AttendanceHistoryStatsResponse(BaseModel):
    present: int
    absent: int
    late: int
    proxy_suspicion: int
    total: int


class AttendanceHistoryResponse(BaseModel):
    items: list[AttendanceReportRecordResponse]
    stats: AttendanceHistoryStatsResponse
    sessions: list[AttendanceSessionTimelineResponse]
    class_options: list[AttendanceFilterOption] = Field(default_factory=list)
    subject_options: list[AttendanceFilterOption] = Field(default_factory=list)
    student_options: list[AttendanceFilterOption] = Field(default_factory=list)


class AttendanceSessionSummaryResponse(BaseModel):
    session_id: UUID
    session_code: str
    class_id: UUID
    class_name: str
    class_code: str
    subject_id: UUID
    subject_name: str
    teacher_id: UUID
    teacher_name: str
    started_at: datetime | None = None
    ended_at: datetime | None = None
    expected_count: int
    present_count: int
    absent_count: int
    late_count: int
    attendance_percentage: int
    verification_method: str
    room: str | None = None


class AttendanceSessionReportResponse(BaseModel):
    summary: AttendanceSessionSummaryResponse
    records: list[AttendanceReportRecordResponse]


class SubjectAttendanceBreakdownResponse(BaseModel):
    subject_id: UUID
    subject_name: str
    present: int
    total: int
    attendance_percentage: int


class AttendanceMonthlyTrendResponse(BaseModel):
    month: str
    present: int
    absent: int
    total: int
    attendance_percentage: int


class AttendanceCalendarEntryResponse(BaseModel):
    date: str
    status: str
    class_name: str
    subject_name: str


class StudentAttendanceResponse(BaseModel):
    overall_attendance: int
    total_sessions: int
    records: list[AttendanceReportRecordResponse]
    recent_sessions: list[AttendanceSessionTimelineResponse]
    subject_breakdown: list[SubjectAttendanceBreakdownResponse]
    monthly_trend: list[AttendanceMonthlyTrendResponse]
    calendar: list[AttendanceCalendarEntryResponse]


class AttendanceAnalyticsTrendPointResponse(BaseModel):
    label: str
    attendance_percentage: int
    present: int
    absent: int
    sessions: int


class AttendanceAnalyticsTopAbsenteeResponse(BaseModel):
    student_id: UUID
    student_name: str
    roll_number: str
    absences: int
    total_sessions: int
    attendance_percentage: int


class AttendanceDistributionResponse(BaseModel):
    present: int
    absent: int
    late: int
    proxy_suspicion: int


class AttendanceAnalyticsResponse(BaseModel):
    average_attendance: int
    total_sessions: int
    daily_attendance: int
    weekly_attendance: int
    monthly_attendance: int
    yearly_attendance: int
    live_sessions: int
    trends: dict[str, list[AttendanceAnalyticsTrendPointResponse]]
    top_absentees: list[AttendanceAnalyticsTopAbsenteeResponse]
    distribution: AttendanceDistributionResponse
    top_classes: list[AttendanceFilterOption] = Field(default_factory=list)


class LiveAttendanceResponse(BaseModel):
    """Role-aware live attendance payload."""

    detail: SessionDetailResponse | None = None
    joinable: list[JoinableSessionResponse] = Field(default_factory=list)
