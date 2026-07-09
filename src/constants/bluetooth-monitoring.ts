import { DEFAULT_BLUETOOTH_SERVICE_UUID } from "@/lib/bluetooth/web-bluetooth-scan";
import type {
  NearbyDevice,
  SignalDataPoint,
  StudentDevice,
  TeacherDevice,
} from "@/types/bluetooth-monitoring";

export const TEACHER_DEVICE: TeacherDevice = {
  name: "AttendAI Beacon",
  sessionCode: "—",
  sessionUuid: "",
  serviceUuid: DEFAULT_BLUETOOTH_SERVICE_UUID,
  rssiThreshold: -70,
  txPower: -59,
  rangeMeters: 10,
};

export const BROADCAST_SESSION_UUID = "";

export function buildStudentDevices(): StudentDevice[] {
  return [];
}

export function buildNearbyDevices(): NearbyDevice[] {
  return [];
}

export function buildInitialSignalHistory(): SignalDataPoint[] {
  return [];
}
