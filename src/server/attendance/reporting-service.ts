import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import type {
  AttendanceAnalyticsResponse,
  AttendanceHistoryResponse,
  AttendanceReportRecordResponse,
  AttendanceSessionReportResponse,
  StudentAttendanceResponse,
} from "@/types/attendance-reporting";

const RECORD_INCLUDE = {
  session: {
    include: {
      course: true,
      subject: true,
      teacher: { include: { user: true } },
    },
  },
  student: { include: { user: true } },
  verification: true,
} satisfies Prisma.AttendanceRecordInclude;

type AttendanceRecordRow = Prisma.AttendanceRecordGetPayload<{
  include: typeof RECORD_INCLUDE;
}>;

export interface HistoryFilters {
  search?: string;
  classId?: string;
  subjectId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
}

async function requireTeacher(user: AuthUser) {
  if (!user.roles.includes("teacher") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Teacher access required");
  }
  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id },
  });
  if (!teacher) {
    throw new NotFoundError("Teacher profile not found");
  }
  return teacher;
}

async function requireStudent(user: AuthUser) {
  if (!user.roles.includes("student") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Student access required");
  }
  const student = await prisma.student.findUnique({
    where: { userId: user.id },
  });
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  return student;
}

export function serializeReportRecord(
  record: AttendanceRecordRow,
): AttendanceReportRecordResponse {
  const session = record.session;
  const course = session?.course;
  const subject = session?.subject;
  const teacherUser = session?.teacher?.user;
  const sessionDt = session?.startedAt ?? record.createdAt;

  return {
    id: record.id,
    session_id: record.sessionId,
    student_id: record.studentId,
    student_name: record.studentName,
    roll_number: record.rollNumber,
    photo_url: record.student?.user?.avatarUrl ?? null,
    class_id: record.courseId,
    class_name: course?.name ?? "",
    class_code: course?.code ?? "",
    subject_id: record.subjectId,
    subject_name: subject?.name ?? "",
    teacher_id: record.teacherId,
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    status: record.status,
    join_time: record.joinedAt?.toISOString() ?? null,
    verification_method: record.verificationMethod,
    created_at: record.createdAt.toISOString(),
    session_date: sessionDt.toISOString().slice(0, 10),
    session_time: sessionDt.toISOString().slice(11, 16),
    proxy_score: record.verification?.riskScore ?? null,
    room: course?.classroomId ?? null,
  };
}

function buildRecordStats(records: AttendanceRecordRow[]) {
  const present = records.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const absent = records.filter((record) => record.status === "ABSENT").length;
  const late = records.filter((record) => record.status === "LATE").length;
  const proxy = records.filter(
    (record) => (record.verification?.riskScore ?? 0) >= 70,
  ).length;
  return {
    present,
    absent,
    late,
    proxy_suspicion: proxy,
    total: records.length,
  };
}

function recordMatchesFilters(
  record: AttendanceRecordRow,
  payload: AttendanceReportRecordResponse,
  filters: HistoryFilters,
): boolean {
  if (filters.classId && record.courseId !== filters.classId) return false;
  if (filters.subjectId && record.subjectId !== filters.subjectId) return false;
  if (filters.studentId && record.studentId !== filters.studentId) return false;
  if (filters.dateFrom && payload.session_date < filters.dateFrom) return false;
  if (filters.dateTo && payload.session_date > filters.dateTo) return false;
  if (filters.search?.trim()) {
    const query = filters.search.trim().toLowerCase();
    const haystack = [
      payload.student_name,
      payload.roll_number,
      payload.class_name,
      payload.class_code,
      payload.subject_name,
      payload.teacher_name,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  return true;
}

function buildClassOptions(records: AttendanceRecordRow[]) {
  const seen = new Map<
    string,
    { id: string; label: string; secondary: string | null }
  >();
  for (const record of records) {
    if (!seen.has(record.courseId)) {
      const course = record.session?.course;
      seen.set(record.courseId, {
        id: record.courseId,
        label: course?.name ?? "",
        secondary: course?.code ?? null,
      });
    }
  }
  return Array.from(seen.values()).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

function buildSubjectOptions(records: AttendanceRecordRow[]) {
  const seen = new Map<
    string,
    { id: string; label: string; secondary: string | null }
  >();
  for (const record of records) {
    if (!seen.has(record.subjectId)) {
      const subject = record.session?.subject;
      seen.set(record.subjectId, {
        id: record.subjectId,
        label: subject?.name ?? "",
        secondary: null,
      });
    }
  }
  return Array.from(seen.values()).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

function buildStudentOptions(records: AttendanceRecordRow[]) {
  const seen = new Map<
    string,
    { id: string; label: string; secondary: string | null }
  >();
  for (const record of records) {
    if (!seen.has(record.studentId)) {
      seen.set(record.studentId, {
        id: record.studentId,
        label: record.studentName,
        secondary: record.rollNumber,
      });
    }
  }
  return Array.from(seen.values()).sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

function serializeTimelineFromSession(session: {
  id: string;
  courseId: string;
  course: { name: string; code: string } | null;
  subject: { name: string } | null;
  startedAt: Date | null;
  endedAt: Date | null;
  expectedCount: number;
  presentCount: number;
  records: Array<{
    status: string;
    verification: { riskScore: number } | null;
  }>;
}) {
  const started = session.startedAt ?? new Date();
  const ended = session.endedAt ?? started;
  const absent = session.records.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const late = session.records.filter(
    (record) => record.status === "LATE",
  ).length;
  const proxyFlags = session.records.filter(
    (record) => (record.verification?.riskScore ?? 0) >= 70,
  ).length;
  const expected = session.expectedCount || session.records.length || 1;
  const attendanceRate = Math.round((session.presentCount / expected) * 100);

  return {
    id: session.id,
    class_id: session.courseId,
    class_name: session.course?.name ?? "",
    class_code: session.course?.code ?? "",
    subject_name: session.subject?.name ?? "",
    date: started.toISOString().slice(0, 10),
    start_time: started.toISOString().slice(11, 16),
    end_time: ended.toISOString().slice(11, 16),
    room: null,
    present: session.presentCount,
    absent,
    late,
    proxy_flags: proxyFlags,
    total_students: expected,
    attendance_rate: attendanceRate,
  };
}

function buildSummaryFromSession(session: {
  id: string;
  sessionCode: string;
  courseId: string;
  subjectId: string;
  teacherId: string;
  course: { name: string; code: string; classroomId: string | null } | null;
  subject: { name: string } | null;
  teacher: { user: { firstName: string; lastName: string } | null } | null;
  startedAt: Date | null;
  endedAt: Date | null;
  expectedCount: number;
  presentCount: number;
  verificationMethod: string;
  records: Array<{ status: string }>;
}) {
  const absent = session.records.filter(
    (record) => record.status === "ABSENT",
  ).length;
  const late = session.records.filter(
    (record) => record.status === "LATE",
  ).length;
  const expected = session.expectedCount || session.records.length || 1;
  const teacherUser = session.teacher?.user;

  return {
    session_id: session.id,
    session_code: session.sessionCode,
    class_id: session.courseId,
    class_name: session.course?.name ?? "",
    class_code: session.course?.code ?? "",
    subject_id: session.subjectId,
    subject_name: session.subject?.name ?? "",
    teacher_id: session.teacherId,
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    started_at: session.startedAt?.toISOString() ?? null,
    ended_at: session.endedAt?.toISOString() ?? null,
    expected_count: expected,
    present_count: session.presentCount,
    absent_count: absent,
    late_count: late,
    attendance_percentage:
      expected > 0 ? Math.round((session.presentCount / expected) * 100) : 0,
    verification_method: session.verificationMethod,
    room: session.course?.classroomId ?? null,
  };
}

function buildSummaryTrend(
  sessions: Array<{
    startedAt: Date | null;
    createdAt: Date;
    presentCount: number;
    expectedCount: number;
    records: Array<{ status: string }>;
  }>,
  granularity: "daily" | "weekly" | "monthly" | "yearly",
) {
  const buckets = new Map<
    string,
    Array<{
      presentCount: number;
      expectedCount: number;
      records: Array<{ status: string }>;
    }>
  >();

  for (const session of sessions) {
    const dt = session.startedAt ?? session.createdAt;
    let key: string;
    if (granularity === "daily") {
      key = dt.toISOString().slice(0, 10);
    } else if (granularity === "weekly") {
      const temp = new Date(dt);
      const day = temp.getUTCDay() || 7;
      temp.setUTCDate(temp.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
      const week = Math.ceil(
        ((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
      );
      key = `${temp.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
    } else if (granularity === "monthly") {
      key = dt.toISOString().slice(0, 7);
    } else {
      key = dt.toISOString().slice(0, 4);
    }
    const bucket = buckets.get(key) ?? [];
    bucket.push(session);
    buckets.set(key, bucket);
  }

  const limits = { daily: 14, weekly: 8, monthly: 12, yearly: 5 };
  const points = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, items]) => {
      const present = items.reduce((sum, item) => sum + item.presentCount, 0);
      const absent = items.reduce(
        (sum, item) =>
          sum +
          item.records.filter((record) => record.status === "ABSENT").length,
        0,
      );
      const sessionsCount = items.length;
      const attendance =
        sessionsCount > 0
          ? Math.round(
              items.reduce((sum, item) => {
                const expected = item.expectedCount || item.records.length || 1;
                return sum + (item.presentCount / expected) * 100;
              }, 0) / sessionsCount,
            )
          : 0;
      return {
        label,
        attendance_percentage: attendance,
        present,
        absent,
        sessions: sessionsCount,
      };
    });

  return points.slice(-limits[granularity]);
}

export async function getHistory(
  user: AuthUser,
  filters: HistoryFilters = {},
): Promise<AttendanceHistoryResponse> {
  const teacher = await requireTeacher(user);
  const records = await prisma.attendanceRecord.findMany({
    where: { teacherId: teacher.id },
    include: RECORD_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  const filteredRecords = records.filter((record) => {
    const payload = serializeReportRecord(record);
    return recordMatchesFilters(record, payload, filters);
  });
  const filteredSerialized = filteredRecords.map(serializeReportRecord);
  const filteredSessionIds = new Set(
    filteredRecords.map((record) => record.sessionId),
  );

  const sessions = await prisma.attendanceSession.findMany({
    where: {
      teacherId: teacher.id,
      id: { in: Array.from(filteredSessionIds) },
    },
    include: {
      course: true,
      subject: true,
      records: { include: { verification: true } },
    },
    orderBy: { startedAt: "desc" },
    take: 20,
  });

  return {
    items: filteredSerialized,
    stats: buildRecordStats(filteredRecords),
    sessions: sessions.map(serializeTimelineFromSession),
    class_options: buildClassOptions(records),
    subject_options: buildSubjectOptions(records),
    student_options: buildStudentOptions(records),
  };
}

export async function getSessionReport(
  user: AuthUser,
  sessionId: string,
): Promise<AttendanceSessionReportResponse> {
  const teacher = await requireTeacher(user);
  const session = await prisma.attendanceSession.findFirst({
    where: { id: sessionId, teacherId: teacher.id },
    include: {
      course: true,
      subject: true,
      teacher: { include: { user: true } },
      records: { include: RECORD_INCLUDE },
      summary: true,
    },
  });
  if (!session) {
    throw new NotFoundError("Session not found");
  }

  const summary = buildSummaryFromSession(session);
  const records = session.records
    .map(serializeReportRecord)
    .sort((a, b) =>
      `${a.student_name}:${a.roll_number}`.localeCompare(
        `${b.student_name}:${b.roll_number}`,
      ),
    );

  return { summary, records };
}

export async function getStudentAttendance(
  user: AuthUser,
): Promise<StudentAttendanceResponse> {
  const student = await requireStudent(user);
  const records = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id },
    include: RECORD_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  const serialized = records.map(serializeReportRecord);
  const totalSessions = records.length;
  const presentCount = records.filter(
    (record) => record.status === "PRESENT",
  ).length;
  const overall =
    totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 0;

  const subjectGroups = new Map<string, AttendanceRecordRow[]>();
  const monthGroups = new Map<string, AttendanceRecordRow[]>();
  const calendar: StudentAttendanceResponse["calendar"] = [];
  const recentSessions: StudentAttendanceResponse["recent_sessions"] = [];

  records.forEach((record) => {
    const payload = serializeReportRecord(record);
    const subjectKey = record.subjectId;
    const subjectBucket = subjectGroups.get(subjectKey) ?? [];
    subjectBucket.push(record);
    subjectGroups.set(subjectKey, subjectBucket);

    const monthKey = payload.session_date.slice(0, 7);
    const monthBucket = monthGroups.get(monthKey) ?? [];
    monthBucket.push(record);
    monthGroups.set(monthKey, monthBucket);

    calendar.push({
      date: payload.session_date,
      status: payload.status,
      class_name: payload.class_name,
      subject_name: payload.subject_name,
    });

    recentSessions.push({
      id: payload.session_id,
      class_id: payload.class_id,
      class_name: payload.class_name,
      class_code: payload.class_code,
      subject_name: payload.subject_name,
      date: payload.session_date,
      start_time: payload.session_time,
      end_time: payload.session_time,
      room: payload.room,
      present: payload.status === "PRESENT" ? 1 : 0,
      absent: payload.status === "ABSENT" ? 1 : 0,
      late: payload.status === "LATE" ? 1 : 0,
      proxy_flags: (payload.proxy_score ?? 0) >= 70 ? 1 : 0,
      total_students: 1,
      attendance_rate: payload.status === "PRESENT" ? 100 : 0,
    });
  });

  const subjectBreakdown = Array.from(subjectGroups.values()).map((items) => {
    const sample = items[0]!;
    const present = items.filter(
      (record) => record.status === "PRESENT",
    ).length;
    const total = items.length;
    return {
      subject_id: sample.subjectId,
      subject_name: sample.session?.subject?.name ?? "",
      present,
      total,
      attendance_percentage:
        total > 0 ? Math.round((present / total) * 100) : 0,
    };
  });
  subjectBreakdown.sort(
    (a, b) => b.attendance_percentage - a.attendance_percentage,
  );

  const monthlyTrend = Array.from(monthGroups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, items]) => {
      const present = items.filter(
        (record) => record.status === "PRESENT",
      ).length;
      const absent = items.filter(
        (record) => record.status === "ABSENT",
      ).length;
      const total = items.length;
      return {
        month,
        present,
        absent,
        total,
        attendance_percentage:
          total > 0 ? Math.round((present / total) * 100) : 0,
      };
    });

  return {
    overall_attendance: overall,
    total_sessions: totalSessions,
    records: serialized,
    recent_sessions: recentSessions.slice(0, 10),
    subject_breakdown: subjectBreakdown,
    monthly_trend: monthlyTrend.slice(-12),
    calendar,
  };
}

export async function getAnalytics(
  user: AuthUser,
): Promise<AttendanceAnalyticsResponse> {
  const teacher = await requireTeacher(user);
  const [records, sessions, activeSession] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { teacherId: teacher.id },
      include: RECORD_INCLUDE,
    }),
    prisma.attendanceSession.findMany({
      where: { teacherId: teacher.id, status: "CLOSED" },
      include: {
        course: true,
        records: { include: { verification: true } },
      },
      orderBy: { startedAt: "desc" },
    }),
    prisma.attendanceSession.findFirst({
      where: { teacherId: teacher.id, status: { in: ["ACTIVE", "PAUSED"] } },
      select: { id: true },
    }),
  ]);

  const sessionStats = sessions.map((session) => {
    const expected = session.expectedCount || session.records.length || 1;
    return {
      ...session,
      attendance_percentage:
        expected > 0 ? Math.round((session.presentCount / expected) * 100) : 0,
    };
  });

  const averageAttendance =
    sessionStats.length > 0
      ? Math.round(
          sessionStats.reduce(
            (sum, item) => sum + item.attendance_percentage,
            0,
          ) / sessionStats.length,
        )
      : 0;

  const now = Date.now();
  const averageForWindow = (days: number) => {
    const cutoff = now - days * 24 * 60 * 60 * 1000;
    const window = sessionStats.filter((session) => {
      const started = session.startedAt ?? session.createdAt;
      return started.getTime() >= cutoff;
    });
    if (window.length === 0) return 0;
    return Math.round(
      window.reduce((sum, item) => sum + item.attendance_percentage, 0) /
        window.length,
    );
  };

  const absentees = new Map<
    string,
    {
      student_id: string;
      student_name: string;
      roll_number: string;
      absences: number;
      total_sessions: number;
      attendance_percentage: number;
    }
  >();

  for (const record of records) {
    const item = absentees.get(record.studentId) ?? {
      student_id: record.studentId,
      student_name: record.studentName,
      roll_number: record.rollNumber,
      absences: 0,
      total_sessions: 0,
      attendance_percentage: 0,
    };
    item.total_sessions += 1;
    if (record.status === "ABSENT") {
      item.absences += 1;
    }
    absentees.set(record.studentId, item);
  }

  const topAbsentees = Array.from(absentees.values())
    .map((item) => {
      const present = item.total_sessions - item.absences;
      return {
        ...item,
        attendance_percentage:
          item.total_sessions > 0
            ? Math.round((present / item.total_sessions) * 100)
            : 0,
      };
    })
    .sort(
      (a, b) =>
        b.absences - a.absences ||
        a.attendance_percentage - b.attendance_percentage ||
        a.student_name.localeCompare(b.student_name),
    )
    .slice(0, 8);

  const classScores = new Map<string, number[]>();
  for (const session of sessionStats) {
    const key = `${session.courseId}::${session.course?.name ?? ""} (${session.course?.code ?? ""})`;
    const scores = classScores.get(key) ?? [];
    scores.push(session.attendance_percentage);
    classScores.set(key, scores);
  }

  const distribution = buildRecordStats(records);

  return {
    average_attendance: averageAttendance,
    total_sessions: sessionStats.length,
    daily_attendance: averageForWindow(1),
    weekly_attendance: averageForWindow(7),
    monthly_attendance: averageForWindow(30),
    yearly_attendance: averageForWindow(365),
    live_sessions: activeSession ? 1 : 0,
    trends: {
      daily: buildSummaryTrend(sessions, "daily"),
      weekly: buildSummaryTrend(sessions, "weekly"),
      monthly: buildSummaryTrend(sessions, "monthly"),
      yearly: buildSummaryTrend(sessions, "yearly"),
    },
    top_absentees: topAbsentees,
    distribution,
    top_classes: Array.from(classScores.entries())
      .map(([key, values]) => {
        const [courseId, label] = key.split("::");
        return {
          id: courseId ?? key,
          label: label ?? key,
          secondary: `${Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)}% attendance`,
        };
      })
      .sort(
        (a, b) =>
          Number.parseInt(b.secondary, 10) - Number.parseInt(a.secondary, 10),
      )
      .slice(0, 6),
  };
}

export function historyExportLines(
  items: AttendanceReportRecordResponse[],
  stats: ReturnType<typeof buildRecordStats>,
): string[] {
  return [
    `Present: ${stats.present}  Absent: ${stats.absent}  Late: ${stats.late}  Proxy flags: ${stats.proxy_suspicion}`,
    "",
    ...items.map(
      (item) =>
        `${item.session_date} ${item.session_time} | ${item.student_name} (${item.roll_number}) | ${item.class_code} ${item.subject_name} | ${item.status}`,
    ),
  ];
}

export function reportExportLines(
  summary: AttendanceSessionReportResponse["summary"],
  records: AttendanceReportRecordResponse[],
): string[] {
  return [
    `Session: ${summary.session_code}`,
    `Class: ${summary.class_name} (${summary.class_code})`,
    `Subject: ${summary.subject_name}`,
    `Present: ${summary.present_count}/${summary.expected_count} (${summary.attendance_percentage}%)`,
    "",
    ...records.map(
      (item) =>
        `${item.student_name} (${item.roll_number}) - ${item.status} - ${item.verification_method ?? "N/A"}`,
    ),
  ];
}
