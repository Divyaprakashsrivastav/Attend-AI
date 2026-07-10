import { attendancePublicUrl } from "@/server/config";
import type {
  AttendanceRiskItem,
  AttendanceRiskSummary,
  AttendanceStatus,
  JoinableSession,
  LiveSession,
  SessionDetail,
  SessionEvent,
  SessionHistoryItem,
  SessionRecord,
  SessionTimer,
} from "@/types/attendance-session-live";

import type { SessionWithDetail } from "./types";

type AttendanceRecordRow = SessionWithDetail["records"][number];
type SessionEventRow = SessionWithDetail["events"][number];

function asUtc(date: Date): Date {
  return new Date(date.getTime());
}

function isoOrNull(date: Date | null | undefined): string | null {
  return date ? asUtc(date).toISOString() : null;
}

export function buildSessionJoinUrl(sessionCode: string): string {
  return `${attendancePublicUrl()}/session/${sessionCode}`;
}

export function computeTimer(session: SessionWithDetail): SessionTimer {
  const now = new Date();
  const totalSeconds = session.durationMinutes * 60;
  let elapsed = 0;
  let remaining = totalSeconds;

  if (session.startedAt) {
    const startedAt = asUtc(session.startedAt);
    let endReference = session.endedAt ? asUtc(session.endedAt) : now;
    if (session.status === "PAUSED" && session.pausedAt) {
      endReference = asUtc(session.pausedAt);
    }
    elapsed = Math.floor((endReference.getTime() - startedAt.getTime()) / 1000);
    elapsed -= session.totalPausedSeconds;
    elapsed = Math.max(0, elapsed);
    remaining = Math.max(0, totalSeconds - elapsed);
  }

  return {
    elapsed_seconds: elapsed,
    remaining_seconds: remaining,
    total_seconds: totalSeconds,
    is_expired: remaining <= 0 && session.status === "ACTIVE",
  };
}

export function serializeSession(
  session: SessionWithDetail,
  timer?: SessionTimer,
  options?: { includeJoinUrl?: boolean },
): LiveSession {
  const teacherUser = session.teacher?.user;
  const resolvedTimer = timer ?? computeTimer(session);
  const expected = session.expectedCount || 1;
  const attendancePct = Math.round((session.presentCount / expected) * 100);
  const absent = Math.max(
    0,
    session.expectedCount - session.presentCount - session.pendingCount,
  );
  const includeJoinUrl = options?.includeJoinUrl !== false;

  return {
    id: session.id,
    session_code: session.sessionCode,
    status: session.status as LiveSession["status"],
    verification_method:
      session.verificationMethod as LiveSession["verification_method"],
    duration_minutes: session.durationMinutes,
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    class_name: session.course?.name ?? "",
    class_code: session.course?.code ?? "",
    subject_name: session.subject?.name ?? "",
    present_count: session.presentCount,
    pending_count: session.pendingCount,
    absent_count: absent,
    expected_count: session.expectedCount,
    attendance_percentage: attendancePct,
    started_at: isoOrNull(session.startedAt),
    ended_at: isoOrNull(session.endedAt),
    expires_at: isoOrNull(session.expiresAt),
    join_url: includeJoinUrl ? buildSessionJoinUrl(session.sessionCode) : null,
    qr_svg: null,
    timer: resolvedTimer,
  };
}

export function serializeRecord(record: AttendanceRecordRow): SessionRecord {
  const payload = (record.verificationPayload ?? {}) as Record<string, unknown>;
  const riskPayload = (payload.risk ?? {}) as { examples?: string[] };

  return {
    id: record.id,
    student_id: record.studentId,
    student_name: record.studentName,
    roll_number: record.rollNumber,
    status: record.status as SessionRecord["status"],
    verification_method:
      record.verificationMethod as SessionRecord["verification_method"],
    verified_at: isoOrNull(record.verifiedAt),
    risk_score: record.verification?.riskScore ?? null,
    risk_confidence: record.verification?.confidence ?? null,
    risk_status:
      (record.verification?.status as SessionRecord["risk_status"]) ?? null,
    risk_reason: record.verification?.reason ?? null,
    risk_examples: riskPayload.examples ?? [],
  };
}

export function serializeEvent(event: SessionEventRow): SessionEvent {
  return {
    id: event.id,
    event_type: event.eventType,
    title: event.title,
    description: event.description,
    student_name: event.studentName,
    timestamp: isoOrNull(event.createdAt),
  };
}

export function sessionToDetail(
  session: SessionWithDetail,
  options?: { includeJoinUrl?: boolean },
): SessionDetail {
  return {
    session: serializeSession(session, undefined, options),
    records: session.records.map(serializeRecord),
    events: session.events.map(serializeEvent),
  };
}

export function sessionToHistoryItem(
  session: SessionWithDetail,
): SessionHistoryItem {
  const expected = session.expectedCount || 1;
  const pct = Math.round((session.presentCount / expected) * 100);

  return {
    id: session.id,
    session_code: session.sessionCode,
    status: session.status as SessionHistoryItem["status"],
    verification_method:
      session.verificationMethod as SessionHistoryItem["verification_method"],
    class_name: session.course?.name ?? "",
    subject_name: session.subject?.name ?? "",
    present_count: session.presentCount,
    expected_count: session.expectedCount,
    attendance_percentage: pct,
    started_at: isoOrNull(session.startedAt),
    ended_at: isoOrNull(session.endedAt),
  };
}

export function serializeJoinableSession(
  session: SessionWithDetail,
  studentId: string,
  record: AttendanceRecordRow | null,
): JoinableSession {
  const teacherUser = session.teacher?.user;
  const timer = computeTimer(session);

  return {
    session_id: session.id,
    session_code: session.sessionCode,
    class_name: session.course?.name ?? "",
    class_code: session.course?.code ?? "",
    subject_name: session.subject?.name ?? "",
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    status: session.status as JoinableSession["status"],
    verification_method:
      session.verificationMethod as JoinableSession["verification_method"],
    duration_minutes: session.durationMinutes,
    joined: record !== null,
    my_status: (record?.status as JoinableSession["my_status"]) ?? null,
    joined_at: record ? isoOrNull(record.verifiedAt ?? record.createdAt) : null,
    timer,
  };
}

export function serializeStudentStatus(
  session: SessionWithDetail,
  record: AttendanceRecordRow | null,
): AttendanceStatus {
  const timer = computeTimer(session);
  const canJoin =
    session.status === "ACTIVE" && !timer.is_expired && record === null;

  return {
    session_id: session.id,
    session_code: session.sessionCode,
    status: session.status as AttendanceStatus["status"],
    joined: record !== null,
    can_join: canJoin,
    my_status: (record?.status as AttendanceStatus["my_status"]) ?? null,
    verification_method: record?.verificationMethod
      ? (record.verificationMethod as AttendanceStatus["verification_method"])
      : null,
    joined_at: record ? isoOrNull(record.verifiedAt ?? record.createdAt) : null,
    timer,
  };
}

export function serializeRiskItem(
  record: AttendanceRecordRow,
): AttendanceRiskItem {
  if (!record.verification) {
    throw new Error("Attendance record has no verification");
  }

  const payload = (record.verificationPayload ?? {}) as Record<string, unknown>;
  const riskPayload = (payload.risk ?? {}) as { examples?: string[] };

  return {
    verification_id: record.verification.id,
    attendance_id: record.id,
    student_id: record.studentId,
    student_name: record.studentName,
    roll_number: record.rollNumber,
    risk_score: record.verification.riskScore,
    confidence: record.verification.confidence,
    reason: record.verification.reason,
    status: record.verification.status as AttendanceRiskItem["status"],
    created_at: isoOrNull(record.verification.createdAt),
    examples: riskPayload.examples ?? [],
  };
}

export function buildRiskSummary(
  session: SessionWithDetail,
  focusRecord: AttendanceRecordRow | null,
): AttendanceRiskSummary {
  const items = session.records
    .filter((record) => record.verification !== null)
    .map(serializeRiskItem)
    .sort((a, b) => b.risk_score - a.risk_score);

  const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  for (const item of items) {
    counts[item.status] += 1;
  }

  const average = items.length
    ? Math.round(
        items.reduce((sum, item) => sum + item.risk_score, 0) / items.length,
      )
    : 0;

  return {
    session_id: session.id,
    attendance_id: focusRecord?.id ?? null,
    average_risk_score: average,
    highest_risk_score: items[0]?.risk_score ?? 0,
    total_verifications: items.length,
    low_count: counts.LOW,
    medium_count: counts.MEDIUM,
    high_count: counts.HIGH,
    critical_count: counts.CRITICAL,
    items,
  };
}
