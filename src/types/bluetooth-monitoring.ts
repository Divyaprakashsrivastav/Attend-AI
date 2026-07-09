export type BroadcastStatus = "IDLE" | "ACTIVE" | "STOPPED";

export type DeviceConnectionStatus =
  "scanning" | "nearby" | "eligible" | "out-of-range";

export type DeviceEventType = "detected" | "eligible";

export interface TeacherDevice {
  name: string;
  sessionCode: string;
  sessionUuid: string;
  serviceUuid: string;
  rssiThreshold: number;
  txPower: number;
  rangeMeters: number;
}

export interface BroadcastInfo {
  status: BroadcastStatus;
  beaconName: string;
  serviceUuid: string;
  sessionUuid: string;
  txPower: number;
  rangeMeters: number;
  rssiThreshold: number;
  startedAt: string | null;
}

export interface NearbyDevice {
  id: string;
  name: string;
  rssi: number;
  distance: number;
  lastPing: number;
}

export interface StudentDevice {
  id: string;
  studentId: string;
  name: string;
  rollNumber: string;
  photoUrl: string;
  deviceName: string;
  status: DeviceConnectionStatus;
  signalStrength: number;
  eligibilityStatus: "ELIGIBLE" | "NOT_ELIGIBLE";
  lastSeenAt: number;
}

export interface DeviceEvent {
  id: string;
  type: DeviceEventType;
  deviceName: string;
  studentName: string;
  signalStrength?: number;
  timestamp: number;
}

export interface SignalDataPoint {
  time: string;
  avgSignal: number;
  peakSignal: number;
  devices: number;
}

export interface BluetoothTeacherStatus {
  attendance_session_id: string;
  attendance_session_code: string;
  class_name: string;
  subject_name: string;
  teacher_name: string;
  status: BroadcastStatus;
  beacon_name: string;
  service_uuid: string;
  session_uuid: string;
  rssi_threshold: number;
  tx_power: number;
  range_meters: number;
  connected_students: number;
  nearby_students: number;
  expected_students: number;
  average_rssi: number | null;
  broadcast_started_at: string | null;
  events: DeviceEvent[];
  student_devices: Array<{
    id: string;
    student_id: string;
    name: string;
    roll_number: string;
    photo_url: string | null;
    device_name: string;
    status: DeviceConnectionStatus;
    signal_strength: number;
    eligibility_status: "ELIGIBLE" | "NOT_ELIGIBLE";
    last_seen_at: number;
  }>;
  nearby_devices: Array<{
    id: string;
    name: string;
    rssi: number;
    distance: number;
    last_ping: number;
  }>;
  signal_history: Array<{
    time: string;
    avg_signal: number;
    peak_signal: number;
    devices: number;
  }>;
}

export interface BluetoothStudentStatus {
  attendance_session_id: string;
  beacon_name: string;
  service_uuid: string;
  session_uuid: string;
  status: BroadcastStatus;
  eligibility_status: "ELIGIBLE" | "NOT_ELIGIBLE";
  rssi_threshold: number;
  tx_power: number | null;
  range_meters: number | null;
  device_name: string | null;
  rssi: number | null;
  estimated_distance_meters: number | null;
  reason: string;
  detected_at: string | null;
  bluetooth_verified: boolean;
  bluetooth_verified_at: string | null;
  signal_strength: number | null;
  verification_method: string | null;
}
