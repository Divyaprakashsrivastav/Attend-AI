import { apiGet } from "@/lib/api/client";
import type {
  AttendanceAnalyticsResponse,
  AttendanceHistoryResponse,
  AttendanceSessionReportResponse,
  StudentAttendanceResponse,
} from "@/types/attendance-reporting";

export interface AttendanceHistoryQuery {
  search?: string;
  classId?: string;
  subjectId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
}

function toQuery(query: AttendanceHistoryQuery & { sessionId?: string } = {}) {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.classId && query.classId !== "all")
    params.set("classId", query.classId);
  if (query.subjectId && query.subjectId !== "all") {
    params.set("subjectId", query.subjectId);
  }
  if (query.studentId && query.studentId !== "all") {
    params.set("studentId", query.studentId);
  }
  if (query.dateFrom) params.set("dateFrom", query.dateFrom);
  if (query.dateTo) params.set("dateTo", query.dateTo);
  if (query.sessionId) params.set("sessionId", query.sessionId);
  const suffix = params.toString();
  return suffix ? `?${suffix}` : "";
}

export const attendanceReportingApi = {
  getHistory: (query: AttendanceHistoryQuery) =>
    apiGet<AttendanceHistoryResponse>(`/attendance/history${toQuery(query)}`),

  getReport: (sessionId: string) =>
    apiGet<AttendanceSessionReportResponse>(`/attendance/report/${sessionId}`),

  getStudent: () => apiGet<StudentAttendanceResponse>("/attendance/student"),

  getAnalytics: () =>
    apiGet<AttendanceAnalyticsResponse>("/attendance/analytics"),

  exportPdfUrl: (query: AttendanceHistoryQuery & { sessionId?: string } = {}) =>
    `/attendance/export/pdf${toQuery(query)}`,

  exportExcelUrl: (
    query: AttendanceHistoryQuery & { sessionId?: string } = {},
  ) => `/attendance/export/excel${toQuery(query)}`,
};
