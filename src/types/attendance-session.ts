export type SessionStatus = "idle" | "active" | "paused" | "ended";

export type BleStatus =
  | "idle"
  | "initializing"
  | "broadcasting"
  | "scanning"
  | "connected"
  | "degraded";

export type TimelineEventType =
  | "session"
  | "check-in"
  | "face-verify"
  | "ble-connect"
  | "ble-disconnect"
  | "warning";

export type StudentCheckInStatus =
  "pending" | "ble-connected" | "face-verified" | "present" | "flagged";

export interface SessionConfig {
  id: string;
  className: string;
  classCode: string;
  room: string;
  totalEnrolled: number;
  scheduledStart: string;
}

export interface SessionStudent {
  id: string;
  name: string;
  rollNumber: string;
  photoUrl: string;
  status: StudentCheckInStatus;
  bleSignal: number;
  faceVerified: boolean;
  checkedInAt?: number;
}

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  studentName?: string;
  timestamp: number;
}

export interface SessionMetrics {
  durationSeconds: number;
  connectedCount: number;
  verifiedCount: number;
  presentCount: number;
  attendancePercent: number;
  bleStatus: BleStatus;
  faceVerificationRate: number;
  signalStrength: number;
}
