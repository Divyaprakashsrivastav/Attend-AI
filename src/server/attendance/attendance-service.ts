import { randomBytes } from "crypto";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import {
  buildRiskSummary,
  computeTimer,
  serializeJoinableSession,
  serializeRiskItem,
  serializeStudentStatus,
  sessionToDetail,
  sessionToHistoryItem,
} from "@/server/attendance/serializers";
import {
  sessionDetailInclude,
  type SessionWithDetail,
} from "@/server/attendance/types";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import {
  evaluateProxyRisk,
  type ProxyRiskAssessment,
} from "@/server/risk/proxy-risk-engine";
import type {
  AttendanceRiskItem,
  AttendanceRiskSummary,
  AttendanceStatus,
  JoinableSession,
  LiveAttendanceResponse,
  SessionCatalog,
  SessionDetail,
  SessionHistoryItem,
  VerificationMethod,
} from "@/types/attendance-session-live";

const ACTIVE_STATUSES = ["ACTIVE", "PAUSED"] as const;

export interface JoinSessionInput {
  sessionId: string;
  deviceFingerprint?: string;
  browser?: string;
  operatingSystem?: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  gpsLatitude?: number;
  gpsLongitude?: number;
}

async function loadSession(
  sessionId: string,
): Promise<SessionWithDetail | null> {
  return prisma.attendanceSession.findUnique({
    where: { id: sessionId },
    include: sessionDetailInclude,
  });
}

async function loadSessionByCode(
  sessionCode: string,
): Promise<SessionWithDetail | null> {
  const session = await prisma.attendanceSession.findFirst({
    where: { sessionCode: sessionCode.toUpperCase().trim() },
    select: { id: true },
  });
  if (!session) return null;
  return loadSession(session.id);
}

async function getTeacherByUserId(userId: string) {
  return prisma.teacher.findUnique({ where: { userId } });
}

async function getStudentByUserId(userId: string) {
  return prisma.student.findUnique({
    where: { userId },
    include: {
      user: true,
      registeredDevices: { where: { isActive: true } },
    },
  });
}

function requireTeacher(user: AuthUser) {
  if (!user.roles.includes("teacher") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Teacher access required");
  }
}

function requireStudent(user: AuthUser) {
  if (!user.roles.includes("student") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Student access required");
  }
}

async function requireTeacherProfile(user: AuthUser) {
  requireTeacher(user);
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) {
    throw new NotFoundError("Teacher profile not found");
  }
  return teacher;
}

async function requireStudentProfile(user: AuthUser) {
  requireStudent(user);
  const student = await getStudentByUserId(user.id);
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  return student;
}

async function generateSessionCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = `ATD-${randomBytes(3).toString("hex").toUpperCase()}`;
    const exists = await prisma.attendanceSession.findUnique({
      where: { sessionCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  throw new ValidationError("Could not generate unique session code");
}

async function rosterCount(courseId: string): Promise<number> {
  return prisma.enrollment.count({ where: { courseId } });
}

async function studentEligibleForCourse(
  studentId: string,
  courseId: string,
): Promise<boolean> {
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    select: { id: true },
  });
  return enrollment !== null;
}

async function addSessionEvent(
  tx: Prisma.TransactionClient,
  sessionId: string,
  eventType: string,
  title: string,
  description: string,
  studentName?: string | null,
) {
  await tx.sessionEvent.create({
    data: {
      sessionId,
      eventType,
      title,
      description,
      studentName: studentName ?? null,
    },
  });
}

async function buildProxyRiskContext(
  recordId: string,
  input: Omit<JoinSessionInput, "sessionId">,
) {
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: recordId },
    include: {
      session: true,
      student: {
        include: { registeredDevices: { where: { isActive: true } } },
      },
    },
  });
  if (!record) {
    throw new NotFoundError("Attendance record not found");
  }

  const history = await prisma.attendanceRecord.findMany({
    where: {
      studentId: record.studentId,
      id: { not: record.id },
    },
    include: { session: true },
    orderBy: { createdAt: "desc" },
  });

  const joinedAt = record.verifiedAt ?? record.createdAt;
  const recentCutoff = new Date(joinedAt.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentAttendanceCount = history.filter(
    (item) => item.createdAt >= recentCutoff,
  ).length;

  const joinOffsets: number[] = [];
  const previousIps: string[] = [];
  for (const item of history) {
    if (item.session?.startedAt) {
      const verified = item.verifiedAt ?? item.createdAt;
      joinOffsets.push(
        Math.floor(
          (verified.getTime() - item.session.startedAt.getTime()) / 1000,
        ),
      );
    }
    const payload = (item.verificationPayload ?? {}) as Record<string, unknown>;
    const riskInputs = (payload.risk_inputs ?? {}) as Record<string, unknown>;
    const previousIp =
      (riskInputs.ip_address as string | undefined) ??
      (payload.ip_address as string | undefined);
    if (previousIp) previousIps.push(String(previousIp));
  }

  const devices = record.student.registeredDevices;
  return {
    attendanceId: record.id,
    studentId: record.studentId,
    sessionId: record.sessionId,
    joinedAt,
    sessionStartedAt: record.session?.startedAt ?? null,
    deviceFingerprint: input.deviceFingerprint,
    browser: input.browser,
    operatingSystem: input.operatingSystem,
    userAgent: input.userAgent,
    ipAddress: input.ipAddress,
    gpsLatitude: input.gpsLatitude,
    gpsLongitude: input.gpsLongitude,
    previousAttendanceCount: history.length,
    recentAttendanceCount,
    averageJoinOffsetSeconds:
      joinOffsets.length > 0
        ? joinOffsets.reduce((sum, value) => sum + value, 0) /
          joinOffsets.length
        : null,
    knownDeviceFingerprints: devices.map((device) => device.fingerprint),
    knownBrowsers: devices.map((device) => device.browser),
    knownOperatingSystems: devices.map((device) => device.platform),
    previousIpAddresses: previousIps,
    multipleDevices:
      new Set(devices.map((device) => device.fingerprint)).size > 1,
  };
}

async function upsertAttendanceVerification(
  recordId: string,
  assessment: ProxyRiskAssessment,
) {
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: recordId },
    include: { verification: true },
  });
  if (!record) return;

  const payload = {
    ...((record.verificationPayload as Record<string, unknown> | null) ?? {}),
    risk_inputs:
      (assessment.signalSnapshot.inputs as Record<string, unknown>) ?? {},
    risk: {
      engine_version: assessment.signalSnapshot.engine_version,
      risk_score: assessment.riskScore,
      confidence: assessment.confidence,
      status: assessment.status,
      reason: assessment.reason,
      examples: assessment.examples,
      factors: assessment.signalSnapshot.factors,
      history: assessment.signalSnapshot.history,
    },
  };

  if (record.verification) {
    await prisma.attendanceVerification.update({
      where: { attendanceId: recordId },
      data: {
        riskScore: assessment.riskScore,
        confidence: assessment.confidence,
        reason: assessment.reason,
        status: assessment.status,
        createdAt: new Date(),
      },
    });
  } else {
    await prisma.attendanceVerification.create({
      data: {
        attendanceId: recordId,
        riskScore: assessment.riskScore,
        confidence: assessment.confidence,
        reason: assessment.reason,
        status: assessment.status,
      },
    });
  }

  await prisma.attendanceRecord.update({
    where: { id: recordId },
    data: { verificationPayload: payload as Prisma.InputJsonValue },
  });
}

async function evaluateRisk(
  recordId: string,
  input: Omit<JoinSessionInput, "sessionId">,
) {
  const context = await buildProxyRiskContext(recordId, input);
  const assessment = evaluateProxyRisk(context);
  await upsertAttendanceVerification(recordId, assessment);
}

async function ensureTeacherCatalog(teacher: {
  id: string;
  institutionId: string;
}) {
  const courseCount = await prisma.course.count({
    where: { teacherId: teacher.id },
  });
  if (courseCount > 0) return;

  const subject = await prisma.subject.create({
    data: {
      institutionId: teacher.institutionId,
      code: "GEN101",
      name: "General Studies",
    },
  });

  await prisma.course.create({
    data: {
      institutionId: teacher.institutionId,
      subjectId: subject.id,
      teacherId: teacher.id,
      code: "GEN101",
      name: "General Class",
      section: "A",
      semester: 1,
      academicYear: "2025-26",
    },
  });
}

function isScannableSession(session: SessionWithDetail): {
  valid: boolean;
  reason: string;
} {
  if (session.endedAt) {
    return { valid: false, reason: "manually ended" };
  }
  if (session.status !== "ACTIVE") {
    return { valid: false, reason: `status=${session.status}` };
  }
  if (session.expiresAt && new Date() >= session.expiresAt) {
    return {
      valid: false,
      reason: `expires_at=${session.expiresAt.toISOString()}`,
    };
  }
  return { valid: true, reason: "" };
}

export async function getCatalog(user: AuthUser): Promise<SessionCatalog> {
  const teacher = await requireTeacherProfile(user);
  await ensureTeacherCatalog(teacher);

  const [courses, subjects] = await Promise.all([
    prisma.course.findMany({
      where: { teacherId: teacher.id },
      include: { subject: true },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({
      where: { institutionId: teacher.institutionId },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    courses: courses.map((course) => ({
      id: course.id,
      code: course.code,
      name: course.name,
      section: course.section,
      subject_id: course.subjectId,
      subject_name: course.subject?.name ?? "",
    })),
    subjects: subjects.map((subject) => ({
      id: subject.id,
      code: subject.code,
      name: subject.name,
    })),
  };
}

export async function startSession(
  user: AuthUser,
  input: {
    courseId: string;
    subjectId: string;
    durationMinutes: number;
    verificationMethod: VerificationMethod;
  },
): Promise<SessionDetail> {
  const teacher = await requireTeacherProfile(user);

  if (input.durationMinutes < 5 || input.durationMinutes > 240) {
    throw new ValidationError("Duration must be between 5 and 240 minutes");
  }

  const method = input.verificationMethod.toUpperCase();
  if (!["BLUETOOTH", "FACE", "BLUETOOTH_FACE", "MANUAL"].includes(method)) {
    throw new ValidationError("Invalid verification method");
  }

  const course = await prisma.course.findFirst({
    where: { id: input.courseId, teacherId: teacher.id },
    include: { subject: true },
  });
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const subject = await prisma.subject.findFirst({
    where: { id: input.subjectId, institutionId: teacher.institutionId },
  });
  if (!subject) {
    throw new NotFoundError("Subject not found");
  }

  const existing = await getActiveSessionForTeacher(teacher.id);
  if (existing) {
    throw new ConflictError("An active session already exists");
  }

  const now = new Date();
  const sessionCode = await generateSessionCode();
  const expectedCount = await rosterCount(course.id);

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.attendanceSession.create({
      data: {
        institutionId: teacher.institutionId,
        courseId: course.id,
        teacherId: teacher.id,
        subjectId: subject.id,
        sessionCode,
        status: "ACTIVE",
        verificationMethod: method,
        durationMinutes: input.durationMinutes,
        startedAt: now,
        expiresAt: new Date(now.getTime() + input.durationMinutes * 60 * 1000),
        expectedCount,
        presentCount: 0,
        pendingCount: 0,
        metadata: { bluetooth_ready: false, face_ready: false },
      },
    });

    await addSessionEvent(
      tx,
      created.id,
      "SESSION",
      "Session started",
      `${course.name} · ${subject.name} · Code ${sessionCode}`,
    );

    return created.id;
  });

  const loaded = await loadSession(session);
  if (!loaded) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(loaded, { includeJoinUrl: true });
}

export async function endSession(
  user: AuthUser,
  sessionId: string,
): Promise<SessionDetail> {
  const teacher = await requireTeacherProfile(user);
  const session = await loadSession(sessionId);
  if (!session || session.teacherId !== teacher.id) {
    throw new NotFoundError("Session not found");
  }
  if (session.status === "CLOSED") {
    throw new ValidationError("Session already ended");
  }

  await prisma.$transaction(async (tx) => {
    const existingStudentIds = new Set(
      session.records.map((record) => record.studentId),
    );
    const roster = await tx.enrollment.findMany({
      where: { courseId: session.courseId },
      include: { student: { include: { user: true } } },
    });

    for (const enrollment of roster) {
      if (existingStudentIds.has(enrollment.studentId)) continue;
      const studentUser = enrollment.student.user;
      await tx.attendanceRecord.create({
        data: {
          institutionId: enrollment.student.institutionId,
          sessionId: session.id,
          studentId: enrollment.studentId,
          courseId: session.courseId,
          subjectId: session.subjectId,
          teacherId: session.teacherId,
          status: "ABSENT",
          verificationMethod: "NONE",
          studentName: studentUser
            ? `${studentUser.firstName} ${studentUser.lastName}`
            : "Student",
          rollNumber: enrollment.student.rollNumber,
          verificationPayload: { source: "session_close_absent" },
        },
      });
    }

    const records = await tx.attendanceRecord.findMany({
      where: { sessionId: session.id },
    });
    const presentCount = records.filter(
      (record) => record.status === "PRESENT",
    ).length;
    const pendingCount = records.filter(
      (record) => record.status === "PENDING",
    ).length;
    const absentCount = records.filter(
      (record) => record.status === "ABSENT",
    ).length;
    const lateCount = records.filter(
      (record) => record.status === "LATE",
    ).length;
    const expectedCount = roster.length;
    const endedAt = new Date();

    await tx.attendanceSession.update({
      where: { id: session.id },
      data: {
        status: "CLOSED",
        endedAt,
        expectedCount,
        presentCount,
        pendingCount,
      },
    });

    await tx.attendanceSummary.upsert({
      where: { sessionId: session.id },
      create: {
        institutionId: session.institutionId,
        sessionId: session.id,
        presentCount,
        absentCount,
        lateCount,
        flaggedCount: 0,
        metadata: {},
      },
      update: {
        presentCount,
        absentCount,
        lateCount,
      },
    });

    await addSessionEvent(
      tx,
      session.id,
      "SESSION",
      "Session ended",
      `${presentCount} of ${expectedCount} marked present`,
    );
  });

  const loaded = await loadSession(sessionId);
  if (!loaded) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(loaded, { includeJoinUrl: true });
}

export async function pauseSession(
  user: AuthUser,
  sessionId: string,
): Promise<SessionDetail> {
  const teacher = await requireTeacherProfile(user);
  const session = await loadSession(sessionId);
  if (!session || session.teacherId !== teacher.id) {
    throw new NotFoundError("Session not found");
  }
  if (session.status !== "ACTIVE") {
    throw new ValidationError("Only active sessions can be paused");
  }

  const pausedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.attendanceSession.update({
      where: { id: session.id },
      data: { status: "PAUSED", pausedAt },
    });
    await addSessionEvent(
      tx,
      session.id,
      "SESSION",
      "Session paused",
      "Timer suspended",
    );
  });

  const loaded = await loadSession(sessionId);
  if (!loaded) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(loaded, { includeJoinUrl: true });
}

export async function resumeSession(
  user: AuthUser,
  sessionId: string,
): Promise<SessionDetail> {
  const teacher = await requireTeacherProfile(user);
  const session = await loadSession(sessionId);
  if (!session || session.teacherId !== teacher.id) {
    throw new NotFoundError("Session not found");
  }
  if (session.status !== "PAUSED") {
    throw new ValidationError("Only paused sessions can be resumed");
  }

  const now = new Date();
  let pausedSeconds = 0;
  if (session.pausedAt) {
    pausedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - session.pausedAt.getTime()) / 1000),
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.attendanceSession.update({
      where: { id: session.id },
      data: {
        status: "ACTIVE",
        pausedAt: null,
        totalPausedSeconds: session.totalPausedSeconds + pausedSeconds,
        expiresAt: session.expiresAt
          ? new Date(session.expiresAt.getTime() + pausedSeconds * 1000)
          : null,
      },
    });
    await addSessionEvent(
      tx,
      session.id,
      "SESSION",
      "Session resumed",
      "Timer running",
    );
  });

  const loaded = await loadSession(sessionId);
  if (!loaded) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(loaded, { includeJoinUrl: true });
}

export async function getActiveSessionForTeacher(
  teacherId: string,
): Promise<SessionWithDetail | null> {
  const session = await prisma.attendanceSession.findFirst({
    where: {
      teacherId,
      status: { in: [...ACTIVE_STATUSES] },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!session) return null;
  return loadSession(session.id);
}

export async function getSessionById(
  sessionId: string,
): Promise<SessionWithDetail | null> {
  return loadSession(sessionId);
}

export async function getScannableSession(
  sessionCode: string,
): Promise<SessionWithDetail> {
  const session = await loadSessionByCode(sessionCode);
  if (!session) {
    throw new NotFoundError("Session not found.");
  }

  const { valid, reason } = isScannableSession(session);
  if (!valid) {
    if (reason === "manually ended") {
      throw new ValidationError("This attendance session has ended.");
    }
    if (reason.startsWith("expires_at")) {
      throw new ValidationError("This attendance session has expired.");
    }
    throw new ValidationError("This attendance session has ended.");
  }

  return session;
}

export async function listHistory(
  user: AuthUser,
  filters?: { search?: string; status?: string },
): Promise<{ items: SessionHistoryItem[]; total: number }> {
  const teacher = await requireTeacherProfile(user);

  let statusFilter: string | undefined;
  if (filters?.status && filters.status.toUpperCase() !== "ALL") {
    const normalized = filters.status.toUpperCase();
    if (!["PENDING", "ACTIVE", "PAUSED", "CLOSED"].includes(normalized)) {
      throw new ValidationError("Invalid status filter");
    }
    statusFilter = normalized;
  }

  const search = filters?.search?.trim().toLowerCase();
  const sessions = await prisma.attendanceSession.findMany({
    where: {
      teacherId: teacher.id,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search
        ? {
            OR: [
              { sessionCode: { contains: search, mode: "insensitive" } },
              { course: { name: { contains: search, mode: "insensitive" } } },
              { course: { code: { contains: search, mode: "insensitive" } } },
              { subject: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: sessionDetailInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const items = sessions.map(sessionToHistoryItem);
  return { items, total: items.length };
}

export async function getSessionDetail(
  user: AuthUser,
  sessionId: string,
): Promise<SessionDetail> {
  const teacher = await requireTeacherProfile(user);
  const session = await loadSession(sessionId);
  if (!session || session.teacherId !== teacher.id) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(session, { includeJoinUrl: true });
}

export async function getSessionForViewer(
  user: AuthUser,
  sessionId: string,
): Promise<SessionDetail> {
  const session = await loadSession(sessionId);
  if (!session) {
    throw new NotFoundError("Session not found");
  }

  if (user.roles.includes("teacher") || user.roles.includes("admin")) {
    const teacher = await getTeacherByUserId(user.id);
    if (teacher && session.teacherId === teacher.id) {
      return sessionToDetail(session, { includeJoinUrl: true });
    }
  }

  if (user.roles.includes("student")) {
    const student = await getStudentByUserId(user.id);
    if (student) {
      const eligible = await studentEligibleForCourse(
        student.id,
        session.courseId,
      );
      const viewable = ["ACTIVE", "PAUSED", "CLOSED"].includes(session.status);
      if (eligible && viewable) {
        return sessionToDetail(session, { includeJoinUrl: true });
      }
    }
  }

  throw new ForbiddenError("You do not have access to this session");
}

async function listLiveSessionsForStudent(
  studentId: string,
): Promise<SessionWithDetail[]> {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((item) => item.courseId);
  if (courseIds.length === 0) return [];

  const sessions = await prisma.attendanceSession.findMany({
    where: {
      courseId: { in: courseIds },
      status: "ACTIVE",
    },
    include: sessionDetailInclude,
    orderBy: { startedAt: "desc" },
  });

  return sessions.filter((session) => !computeTimer(session).is_expired);
}

export async function studentJoin(
  user: AuthUser,
  input: JoinSessionInput,
): Promise<SessionDetail> {
  const student = await requireStudentProfile(user);
  const session = await loadSession(input.sessionId);
  if (!session) {
    throw new ValidationError("Session not found");
  }
  if (session.status !== "ACTIVE") {
    throw new ValidationError("Session is not live");
  }
  if (computeTimer(session).is_expired) {
    throw new ValidationError("Session has expired");
  }
  if (!(await studentEligibleForCourse(student.id, session.courseId))) {
    throw new ValidationError("You are not enrolled in this class");
  }

  const existing = await prisma.attendanceRecord.findUnique({
    where: {
      sessionId_studentId: { sessionId: session.id, studentId: student.id },
    },
  });
  if (existing) {
    throw new ConflictError("Already joined this session");
  }

  const now = new Date();
  const studentUser = student.user;
  const record = await prisma.$transaction(async (tx) => {
    const created = await tx.attendanceRecord.create({
      data: {
        institutionId: student.institutionId,
        sessionId: session.id,
        studentId: student.id,
        courseId: session.courseId,
        subjectId: session.subjectId,
        teacherId: session.teacherId,
        status: "PRESENT",
        verificationMethod: "MANUAL",
        verifiedAt: now,
        joinedAt: now,
        studentName: studentUser
          ? `${studentUser.firstName} ${studentUser.lastName}`
          : "Student",
        rollNumber: student.rollNumber,
        verificationPayload: { source: "manual_join" },
      },
    });

    await tx.attendanceSession.update({
      where: { id: session.id },
      data: { presentCount: { increment: 1 } },
    });

    await addSessionEvent(
      tx,
      session.id,
      "CHECK_IN",
      "Attendance recorded",
      `${created.studentName} marked present via student portal`,
      created.studentName,
    );

    return created;
  });

  await evaluateRisk(record.id, input);

  const loaded = await loadSession(session.id);
  if (!loaded) {
    throw new NotFoundError("Session not found");
  }
  return sessionToDetail(loaded);
}

export async function getLiveView(
  user: AuthUser,
): Promise<LiveAttendanceResponse> {
  if (user.roles.includes("teacher") || user.roles.includes("admin")) {
    const teacher = await getTeacherByUserId(user.id);
    if (!teacher) {
      throw new NotFoundError("Teacher profile not found");
    }
    const active = await getActiveSessionForTeacher(teacher.id);
    return {
      detail: active ? sessionToDetail(active, { includeJoinUrl: true }) : null,
      joinable: [],
    };
  }

  if (user.roles.includes("student")) {
    const student = await requireStudentProfile(user);
    const sessions = await listLiveSessionsForStudent(student.id);
    const joinable: JoinableSession[] = [];
    for (const session of sessions) {
      const record = await prisma.attendanceRecord.findUnique({
        where: {
          sessionId_studentId: { sessionId: session.id, studentId: student.id },
        },
        include: { verification: true },
      });
      joinable.push(serializeJoinableSession(session, student.id, record));
    }
    return { detail: null, joinable };
  }

  throw new ForbiddenError("Access denied");
}

export async function getStudentActive(
  user: AuthUser,
): Promise<JoinableSession | null> {
  const student = await requireStudentProfile(user);
  const sessions = await listLiveSessionsForStudent(student.id);
  const session = sessions[0];
  if (!session) return null;

  const record = await prisma.attendanceRecord.findUnique({
    where: {
      sessionId_studentId: { sessionId: session.id, studentId: student.id },
    },
    include: { verification: true },
  });
  return serializeJoinableSession(session, student.id, record);
}

export async function getStudentStatus(
  user: AuthUser,
  sessionId: string,
): Promise<AttendanceStatus> {
  const student = await requireStudentProfile(user);
  const session = await loadSession(sessionId);
  if (!session) {
    throw new NotFoundError("Session not found");
  }

  const eligible = await studentEligibleForCourse(student.id, session.courseId);
  const viewable = ["ACTIVE", "PAUSED", "CLOSED"].includes(session.status);
  if (!eligible || !viewable) {
    throw new ForbiddenError("You do not have access to this session");
  }

  const record = await prisma.attendanceRecord.findUnique({
    where: {
      sessionId_studentId: { sessionId: session.id, studentId: student.id },
    },
    include: { verification: true },
  });
  return serializeStudentStatus(session, record);
}

async function authorizeRecordAccess(user: AuthUser, recordId: string) {
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: recordId },
    include: { session: true },
  });
  if (!record) {
    throw new NotFoundError("Attendance record not found");
  }

  if (user.roles.includes("admin")) return record;

  if (user.roles.includes("teacher")) {
    const teacher = await getTeacherByUserId(user.id);
    if (teacher && record.session?.teacherId === teacher.id) {
      return record;
    }
  }

  if (user.roles.includes("student")) {
    const student = await getStudentByUserId(user.id);
    if (student && record.studentId === student.id) {
      return record;
    }
  }

  throw new ForbiddenError("You do not have access to this attendance record");
}

export async function verifyAttendance(
  user: AuthUser,
  attendanceId: string,
  input: Omit<JoinSessionInput, "sessionId">,
): Promise<AttendanceRiskItem> {
  await authorizeRecordAccess(user, attendanceId);
  await evaluateRisk(attendanceId, input);

  const record = await prisma.attendanceRecord.findUnique({
    where: { id: attendanceId },
    include: { verification: true },
  });
  if (!record) {
    throw new NotFoundError("Attendance record not found");
  }
  return serializeRiskItem(record);
}

export async function getRisk(
  user: AuthUser,
  params: { sessionId?: string; attendanceId?: string },
): Promise<AttendanceRiskSummary> {
  if (params.attendanceId) {
    const record = await authorizeRecordAccess(user, params.attendanceId);
    const session = await loadSession(record.sessionId);
    if (!session) {
      throw new NotFoundError("Session not found");
    }
    const focus = session.records.find((item) => item.id === record.id) ?? null;
    return buildRiskSummary(session, focus);
  }

  if (!params.sessionId) {
    throw new ValidationError("session_id or attendance_id is required");
  }

  const session = await loadSession(params.sessionId);
  if (!session) {
    throw new NotFoundError("Session not found");
  }

  if (!user.roles.includes("admin")) {
    if (!user.roles.includes("teacher")) {
      throw new ForbiddenError("Teacher access required");
    }
    const teacher = await getTeacherByUserId(user.id);
    if (!teacher || session.teacherId !== teacher.id) {
      throw new ForbiddenError("You do not have access to this session");
    }
  }

  return buildRiskSummary(session, null);
}

export async function getActiveSessionDetail(
  user: AuthUser,
): Promise<SessionDetail | null> {
  const teacher = await requireTeacherProfile(user);
  const active = await getActiveSessionForTeacher(teacher.id);
  if (!active) return null;
  return sessionToDetail(active, { includeJoinUrl: true });
}
