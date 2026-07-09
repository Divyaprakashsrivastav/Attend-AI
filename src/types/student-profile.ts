export interface StudentProfile {
  student_id: string;
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  institution_name: string;
  roll_number: string;
  phone: string | null;
  avatar_url: string | null;
  department: string | null;
  semester: number | null;
  section: string | null;
  batch: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  onboarding_completed: boolean;
  profile_completed: boolean;
  face_registered: boolean;
  face_registered_at?: string | null;
  device_registered: boolean;
}

export interface StudentProfileUpdate {
  phone?: string | null;
  avatar_url?: string | null;
  department?: string | null;
  semester?: number | null;
  section?: string | null;
  batch?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  face_registered?: boolean | null;
}

export interface DeviceRegisterPayload {
  fingerprint: string;
  browser: string;
  platform: string;
  user_agent?: string | null;
}

export interface OnboardingCompleteResponse {
  message: string;
  profile: StudentProfile;
}

export type FaceCaptureAngle = "front" | "left" | "right" | "up" | "down";

export interface StudentFaceStatus {
  student_id: string;
  face_registered: boolean;
  registered_at: string | null;
}

export interface FaceRegistrationCapturePayload {
  angle: FaceCaptureAngle;
  image_data_url: string;
  face_count: number;
  detection_confidence?: number | null;
  captured_at?: string | null;
  bounding_box?: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
}

export interface StudentFaceRegisterPayload {
  captures: FaceRegistrationCapturePayload[];
}

export interface StudentFaceRegisterResponse {
  message: string;
  status: StudentFaceStatus;
}
