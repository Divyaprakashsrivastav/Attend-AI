import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  DeviceRegisterPayload,
  StudentFaceRegisterPayload,
  StudentFaceRegisterResponse,
  StudentFaceStatus,
  OnboardingCompleteResponse,
  StudentProfile,
  StudentProfileUpdate,
} from "@/types/student-profile";

export const studentApi = {
  getProfile: () => apiGet<StudentProfile>("/student/profile"),
  updateProfile: (payload: StudentProfileUpdate) =>
    apiPut<StudentProfile>("/student/profile", payload),
  getFaceStatus: () => apiGet<StudentFaceStatus>("/student/face/status"),
  registerFace: (payload: StudentFaceRegisterPayload) =>
    apiPost<StudentFaceRegisterResponse>("/student/face/register", payload),
  registerDevice: (payload: DeviceRegisterPayload) =>
    apiPost<StudentProfile>("/student/device/register", payload),
  completeOnboarding: () =>
    apiPost<OnboardingCompleteResponse>("/student/onboarding/complete", {}),
};
