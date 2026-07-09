export type SessionStatus = "PENDING" | "ACTIVE" | "PAUSED" | "CLOSED";

export type VerificationMethod =
  "BLUETOOTH" | "FACE" | "BLUETOOTH_FACE" | "MANUAL";

export type RecordStatus =
  "PENDING" | "PRESENT" | "ABSENT" | "LATE" | "FLAGGED";

export type RiskStatus = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface SessionTimer {
  elapsed_seconds: number;
  remaining_seconds: number;
  total_seconds: number;
  is_expired: boolean;
}

export interface CourseOption {
  id: string;
  code: string;
  name: string;
  section: string;
  subject_id: string;
  subject_name: string;
}

export interface SubjectOption {
  id: string;
  code: string;
  name: string;
}

export interface SessionCatalog {
  courses: CourseOption[];
  subjects: SubjectOption[];
}

export interface LiveSession {
  id: string;
  session_code: string;
  status: SessionStatus;
  verification_method: VerificationMethod;
  duration_minutes: number;
  teacher_name: string;
  class_name: string;
  class_code: string;
  subject_name: string;
  present_count: number;
  pending_count: number;
  absent_count: number;
  expected_count: number;
  attendance_percentage: number;
  started_at: string | null;
  ended_at: string | null;
  expires_at: string | null;
  join_url: string | null;
  qr_svg: string | null;
  timer: SessionTimer;
}

export interface SessionRecord {
  id: string;
  student_id: string;
  student_name: string;
  roll_number: string;
  status: RecordStatus;
  verification_method: VerificationMethod | null;
  verified_at: string | null;
  risk_score: number | null;
  risk_confidence: number | null;
  risk_status: RiskStatus | null;
  risk_reason: string | null;
  risk_examples: string[];
}

export interface SessionEvent {
  id: string;
  event_type: string;
  title: string;
  description: string;
  student_name: string | null;
  timestamp: string | null;
}

export interface SessionDetail {
  session: LiveSession;
  records: SessionRecord[];
  events: SessionEvent[];
}

export interface SessionLookupResponse {
  session: LiveSession;
}

export interface SessionHistoryItem {
  id: string;
  session_code: string;
  status: SessionStatus;
  verification_method: VerificationMethod;
  class_name: string;
  subject_name: string;
  present_count: number;
  expected_count: number;
  attendance_percentage: number;
  started_at: string | null;
  ended_at: string | null;
}

export interface SessionLiveUpdate {
  type: "session_update";
  session: LiveSession;
  records: SessionRecord[];
  events: SessionEvent[];
}

export interface StartSessionPayload {
  course_id: string;
  subject_id: string;
  duration_minutes: number;
  verification_method: VerificationMethod;
}

export interface JoinAttendancePayload {
  session_id: string;
  device_fingerprint?: string;
  browser?: string;
  operating_system?: string;
  gps_latitude?: number;
  gps_longitude?: number;
}

export interface FaceBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FaceVerificationStatus =
  | "FACE_DETECTED"
  | "FACE_NOT_FOUND"
  | "MOVE_CLOSER"
  | "LIGHTING_TOO_DARK"
  | "MULTIPLE_FACES_DETECTED"
  | "LOW_CONFIDENCE"
  | "FACE_MISMATCH"
  | "VERIFICATION_SUCCESS";

export interface FaceVerificationPayload extends JoinAttendancePayload {
  provider: string;
  face_count: number;
  image_data_url: string;
  detection_confidence?: number;
  brightness_score?: number;
  face_area_ratio?: number;
  frame_width?: number;
  frame_height?: number;
  captured_at?: string;
  bounding_box?: FaceBoundingBox;
}

export interface FaceVerificationResponse {
  session_id: string;
  session_code: string;
  verified: boolean;
  status: FaceVerificationStatus;
  message: string;
  provider: string;
  bluetooth_verified: boolean;
  verification_token: string | null;
  verification_expires_at: string | null;
  face_count: number;
  detection_confidence: number | null;
  brightness_score: number | null;
  face_area_ratio: number | null;
  similarity_score: number | null;
  similarity_threshold: number | null;
}

export interface AttendanceMarkPayload extends FaceVerificationPayload {
  verification_token: string;
}

export interface AttendanceMarkReceipt {
  attendance_id: string;
  session_id: string;
  session_code: string;
  student_id: string;
  student_name: string;
  teacher_id: string;
  teacher_name: string;
  class_id: string;
  class_name: string;
  subject_name: string;
  status: RecordStatus;
  marked_at: string;
  verification_method: VerificationMethod;
  bluetooth_verified: boolean;
  face_verified: boolean;
  date: string;
  time: string;
}

export interface JoinableSession {
  session_id: string;
  session_code: string;
  class_name: string;
  class_code: string;
  subject_name: string;
  teacher_name: string;
  status: SessionStatus;
  verification_method: VerificationMethod;
  duration_minutes: number;
  joined: boolean;
  my_status: RecordStatus | null;
  joined_at: string | null;
  timer: SessionTimer;
}

export interface AttendanceStatus {
  session_id: string;
  session_code: string;
  status: SessionStatus;
  joined: boolean;
  can_join: boolean;
  my_status: RecordStatus | null;
  verification_method: VerificationMethod | null;
  joined_at: string | null;
  timer: SessionTimer | null;
}

export interface LiveAttendanceResponse {
  detail: SessionDetail | null;
  joinable: JoinableSession[];
}

export interface AttendanceRiskItem {
  verification_id: string;
  attendance_id: string;
  student_id: string;
  student_name: string;
  roll_number: string;
  risk_score: number;
  confidence: number;
  reason: string;
  status: RiskStatus;
  created_at: string | null;
  examples: string[];
}

export interface AttendanceRiskSummary {
  session_id: string;
  attendance_id: string | null;
  average_risk_score: number;
  highest_risk_score: number;
  total_verifications: number;
  low_count: number;
  medium_count: number;
  high_count: number;
  critical_count: number;
  items: AttendanceRiskItem[];
}
