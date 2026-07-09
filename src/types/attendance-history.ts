export type AttendanceStatus =
  "present" | "absent" | "late" | "proxy-suspicion";

export type VerificationMethod = "face+ble" | "ble" | "manual" | "none";

export type AttendanceHistorySortField =
  "studentName" | "sessionDate" | "className" | "status" | "checkInTime";

export type SortDirection = "asc" | "desc";

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  photoUrl: string;
  className: string;
  classCode: string;
  sessionDate: string;
  sessionTime: string;
  checkInTime: string | null;
  status: AttendanceStatus;
  verificationMethod: VerificationMethod;
  proxyScore: number | null;
  room: string;
}

export interface AttendanceSessionEvent {
  id: string;
  classId: string;
  className: string;
  classCode: string;
  subjectName: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string | null;
  present: number;
  absent: number;
  late: number;
  proxyFlags: number;
  totalStudents: number;
  attendanceRate: number;
}

export interface AttendanceHistoryFilters {
  search: string;
  classId: string;
  subjectId: string;
  studentId: string;
  dateFrom: string;
  dateTo: string;
}

export interface AttendanceHistorySort {
  field: AttendanceHistorySortField;
  direction: SortDirection;
}

export interface AttendanceStatusStats {
  present: number;
  absent: number;
  late: number;
  proxySuspicion: number;
  total: number;
}

export interface AttendanceDailyChartPoint {
  date: string;
  label: string;
  present: number;
  absent: number;
  late: number;
  proxy: number;
}

export const DEFAULT_ATTENDANCE_HISTORY_FILTERS: AttendanceHistoryFilters = {
  search: "",
  classId: "all",
  subjectId: "all",
  studentId: "all",
  dateFrom: "",
  dateTo: "",
};

export const DEFAULT_ATTENDANCE_HISTORY_SORT: AttendanceHistorySort = {
  field: "sessionDate",
  direction: "desc",
};
