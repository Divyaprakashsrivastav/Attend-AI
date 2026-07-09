import { apiGet, apiGetPublic, apiPost } from "@/lib/api/client";
import type {
  AttendanceMarkPayload,
  AttendanceMarkReceipt,
  AttendanceStatus,
  AttendanceRiskItem,
  AttendanceRiskSummary,
  FaceVerificationPayload,
  FaceVerificationResponse,
  JoinAttendancePayload,
  LiveAttendanceResponse,
  JoinableSession,
  SessionCatalog,
  SessionDetail,
  SessionHistoryItem,
  SessionLookupResponse,
  StartSessionPayload,
} from "@/types/attendance-session-live";

export const attendanceApi = {
  getCatalog: () => apiGet<SessionCatalog>("/attendance/session/catalog"),

  getActive: () => apiGet<SessionDetail | null>("/attendance/session/active"),

  getStudentActive: () =>
    apiGet<JoinableSession | null>("/attendance/session/student-active"),

  getStatus: (sessionId: string) =>
    apiGet<AttendanceStatus>(`/attendance/status?session_id=${sessionId}`),

  getLive: () => apiGet<LiveAttendanceResponse>("/attendance/live"),

  join: (payload: JoinAttendancePayload) =>
    apiPost<SessionDetail>("/attendance/join", payload),

  verify: (
    payload: Omit<JoinAttendancePayload, "session_id"> & {
      attendance_id: string;
    },
  ) => apiPost<AttendanceRiskItem>("/attendance/verify", payload),

  verifyFace: (payload: FaceVerificationPayload) =>
    apiPost<FaceVerificationResponse>("/attendance/verify-face", payload),

  markAttendance: (payload: AttendanceMarkPayload) =>
    apiPost<AttendanceMarkReceipt>("/attendance/mark", payload),

  getRisk: (params: { sessionId?: string; attendanceId?: string }) => {
    const query = new URLSearchParams();
    if (params.sessionId) query.set("session_id", params.sessionId);
    if (params.attendanceId) query.set("attendance_id", params.attendanceId);
    return apiGet<AttendanceRiskSummary>(
      `/attendance/risk?${query.toString()}`,
    );
  },

  getSession: (sessionId: string) =>
    apiGet<SessionDetail>(`/attendance/session/detail/${sessionId}`),

  getSessionByCode: (sessionCode: string) =>
    apiGetPublic<SessionLookupResponse>(`/attendance/session/${sessionCode}`),

  getHistory: (params?: { search?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiGet<{ items: SessionHistoryItem[]; total: number }>(
      `/attendance/session/history${qs ? `?${qs}` : ""}`,
    );
  },

  start: (payload: StartSessionPayload) =>
    apiPost<SessionDetail>("/attendance/session/start", payload),

  end: (sessionId: string) =>
    apiPost<SessionDetail>("/attendance/session/end", {
      session_id: sessionId,
    }),

  pause: (sessionId: string) =>
    apiPost<SessionDetail>("/attendance/session/pause", {
      session_id: sessionId,
    }),

  resume: (sessionId: string) =>
    apiPost<SessionDetail>("/attendance/session/resume", {
      session_id: sessionId,
    }),
};
