export interface AttendanceFilterOption {
  id: string;
  label: string;
  secondary: string | null;
}

export interface AttendanceReportRecordResponse {
  id: string;
  session_id: string;
  student_id: string;
  student_name: string;
  roll_number: string;
  photo_url: string | null;
  class_id: string;
  class_name: string;
  class_code: string;
  subject_id: string;
  subject_name: string;
  teacher_id: string;
  teacher_name: string;
  status: string;
  join_time: string | null;
  verification_method: string | null;
  created_at: string;
  session_date: string;
  session_time: string;
  proxy_score: number | null;
  room: string | null;
}

export interface AttendanceSessionTimelineResponse {
  id: string;
  class_id: string;
  class_name: string;
  class_code: string;
  subject_name: string;
  date: string;
  start_time: string;
  end_time: string;
  room: string | null;
  present: number;
  absent: number;
  late: number;
  proxy_flags: number;
  total_students: number;
  attendance_rate: number;
}

export interface AttendanceHistoryStatsResponse {
  present: number;
  absent: number;
  late: number;
  proxy_suspicion: number;
  total: number;
}

export interface AttendanceHistoryResponse {
  items: AttendanceReportRecordResponse[];
  stats: AttendanceHistoryStatsResponse;
  sessions: AttendanceSessionTimelineResponse[];
  class_options: AttendanceFilterOption[];
  subject_options: AttendanceFilterOption[];
  student_options: AttendanceFilterOption[];
}

export interface AttendanceSessionSummaryResponse {
  session_id: string;
  session_code: string;
  class_id: string;
  class_name: string;
  class_code: string;
  subject_id: string;
  subject_name: string;
  teacher_id: string;
  teacher_name: string;
  started_at: string | null;
  ended_at: string | null;
  expected_count: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  attendance_percentage: number;
  verification_method: string;
  room: string | null;
}

export interface AttendanceSessionReportResponse {
  summary: AttendanceSessionSummaryResponse;
  records: AttendanceReportRecordResponse[];
}

export interface SubjectAttendanceBreakdownResponse {
  subject_id: string;
  subject_name: string;
  present: number;
  total: number;
  attendance_percentage: number;
}

export interface AttendanceMonthlyTrendResponse {
  month: string;
  present: number;
  absent: number;
  total: number;
  attendance_percentage: number;
}

export interface AttendanceCalendarEntryResponse {
  date: string;
  status: string;
  class_name: string;
  subject_name: string;
}

export interface StudentAttendanceResponse {
  overall_attendance: number;
  total_sessions: number;
  records: AttendanceReportRecordResponse[];
  recent_sessions: AttendanceSessionTimelineResponse[];
  subject_breakdown: SubjectAttendanceBreakdownResponse[];
  monthly_trend: AttendanceMonthlyTrendResponse[];
  calendar: AttendanceCalendarEntryResponse[];
}

export interface AttendanceAnalyticsTrendPointResponse {
  label: string;
  attendance_percentage: number;
  present: number;
  absent: number;
  sessions: number;
}

export interface AttendanceAnalyticsTopAbsenteeResponse {
  student_id: string;
  student_name: string;
  roll_number: string;
  absences: number;
  total_sessions: number;
  attendance_percentage: number;
}

export interface AttendanceDistributionResponse {
  present: number;
  absent: number;
  late: number;
  proxy_suspicion: number;
}

export interface AttendanceAnalyticsResponse {
  average_attendance: number;
  total_sessions: number;
  daily_attendance: number;
  weekly_attendance: number;
  monthly_attendance: number;
  yearly_attendance: number;
  live_sessions: number;
  trends: Record<string, AttendanceAnalyticsTrendPointResponse[]>;
  top_absentees: AttendanceAnalyticsTopAbsenteeResponse[];
  distribution: AttendanceDistributionResponse;
  top_classes: AttendanceFilterOption[];
}
