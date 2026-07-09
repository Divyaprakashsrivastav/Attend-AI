"""Bluetooth attendance eligibility schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class BluetoothSessionStartRequest(BaseModel):
    session_id: UUID
    beacon_name: str | None = Field(default=None, max_length=120)
    rssi_threshold: int | None = Field(default=None, ge=-100, le=-20)
    tx_power: int | None = Field(default=None, ge=-120, le=20)
    range_meters: int | None = Field(default=None, ge=1, le=100)


class BluetoothSessionStopRequest(BaseModel):
    session_id: UUID


class BluetoothDetectionReportRequest(BaseModel):
    session_id: UUID
    device_name: str | None = Field(default=None, max_length=120)
    device_identifier: str | None = Field(default=None, max_length=255)
    rssi: int = Field(ge=-100, le=0)
    tx_power: int | None = Field(default=None, ge=-120, le=20)
    estimated_distance_meters: float | None = Field(default=None, ge=0, le=1000)
    detected_at: datetime | None = None
    payload: dict | None = None


class BluetoothVerificationRequest(BluetoothDetectionReportRequest):
    pass


class BluetoothEventResponse(BaseModel):
    id: UUID
    type: str
    device_name: str
    student_name: str
    signal_strength: int
    timestamp: int


class BluetoothStudentDeviceResponse(BaseModel):
    id: UUID
    student_id: UUID
    name: str
    roll_number: str
    photo_url: str | None = None
    device_name: str
    status: str
    signal_strength: int
    eligibility_status: str
    last_seen_at: int


class BluetoothNearbyDeviceResponse(BaseModel):
    id: UUID
    name: str
    rssi: int
    distance: float
    last_ping: int


class BluetoothSignalPointResponse(BaseModel):
    time: str
    avg_signal: int
    peak_signal: int
    devices: int


class BluetoothTeacherStatusResponse(BaseModel):
    attendance_session_id: UUID
    attendance_session_code: str
    class_name: str
    subject_name: str
    teacher_name: str
    status: str
    beacon_name: str
    service_uuid: str
    session_uuid: str
    rssi_threshold: int
    tx_power: int
    range_meters: int
    connected_students: int
    nearby_students: int
    expected_students: int
    average_rssi: int | None = None
    broadcast_started_at: str | None = None
    events: list[BluetoothEventResponse] = Field(default_factory=list)
    student_devices: list[BluetoothStudentDeviceResponse] = Field(default_factory=list)
    nearby_devices: list[BluetoothNearbyDeviceResponse] = Field(default_factory=list)
    signal_history: list[BluetoothSignalPointResponse] = Field(default_factory=list)


class BluetoothStudentStatusResponse(BaseModel):
    attendance_session_id: UUID
    beacon_name: str
    service_uuid: str
    session_uuid: str
    status: str
    eligibility_status: str
    rssi_threshold: int
    tx_power: int | None = None
    range_meters: int | None = None
    device_name: str | None = None
    rssi: int | None = None
    estimated_distance_meters: float | None = None
    reason: str
    detected_at: str | None = None
    bluetooth_verified: bool = False
    bluetooth_verified_at: str | None = None
    signal_strength: int | None = None
    verification_method: str | None = None
