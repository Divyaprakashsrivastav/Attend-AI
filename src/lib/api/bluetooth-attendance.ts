import { apiGet, apiPost } from "@/lib/api/client";
import type {
  BluetoothStudentStatus,
  BluetoothTeacherStatus,
} from "@/types/bluetooth-monitoring";

export const bluetoothAttendanceApi = {
  getTeacherStatus: (sessionId?: string) =>
    apiGet<BluetoothTeacherStatus>(
      `/attendance/bluetooth/teacher${sessionId ? `?session_id=${sessionId}` : ""}`,
    ),

  start: (payload: {
    session_id: string;
    beacon_name?: string;
    rssi_threshold?: number;
    tx_power?: number;
    range_meters?: number;
  }) => apiPost<BluetoothTeacherStatus>("/attendance/bluetooth/start", payload),

  stop: (sessionId: string) =>
    apiPost<BluetoothTeacherStatus>("/attendance/bluetooth/stop", {
      session_id: sessionId,
    }),

  getStudentStatus: (sessionId: string) =>
    apiGet<BluetoothStudentStatus>(
      `/attendance/bluetooth/student?session_id=${sessionId}`,
    ),

  getVerificationStatus: (sessionId: string) =>
    apiGet<BluetoothStudentStatus>(
      `/attendance/bluetooth/status?session_id=${sessionId}`,
    ),

  reportDetection: (payload: {
    session_id: string;
    device_name?: string;
    device_identifier?: string;
    rssi: number;
    tx_power?: number;
    estimated_distance_meters?: number;
    detected_at?: string;
    payload?: Record<string, unknown>;
  }) =>
    apiPost<BluetoothStudentStatus>("/attendance/bluetooth/detect", payload),

  verifyBluetooth: (payload: {
    session_id: string;
    device_name?: string;
    device_identifier?: string;
    rssi: number;
    tx_power?: number;
    estimated_distance_meters?: number;
    detected_at?: string;
    payload?: Record<string, unknown>;
  }) =>
    apiPost<BluetoothStudentStatus>("/attendance/bluetooth/verify", payload),
};
