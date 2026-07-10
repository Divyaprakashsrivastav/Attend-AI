import { createHmac, randomBytes, randomUUID } from "crypto";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { serverConfig } from "@/server/config";
import type { AuthUser } from "@/server/auth/types";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

const SESSION_INCLUDE = {
  course: true,
  subject: true,
  teacher: { include: { user: true } },
  bluetoothSession: {
    include: {
      detections: {
        include: {
          student: { include: { user: true } },
        },
        orderBy: { createdAt: "desc" as const },
      },
    },
  },
} satisfies Prisma.AttendanceSessionInclude;

type AttendanceSessionDetail = Prisma.AttendanceSessionGetPayload<{
  include: typeof SESSION_INCLUDE;
}>;

type BluetoothDetectionRow = NonNullable<
  AttendanceSessionDetail["bluetoothSession"]
>["detections"][number];

export interface DetectionInput {
  sessionId: string;
  deviceName?: string | null;
  deviceIdentifier?: string | null;
  rssi: number;
  txPower?: number | null;
  estimatedDistanceMeters?: number | null;
  detectedAt?: string | null;
  payload?: Record<string, unknown> | null;
}

function defaultBeaconName(sessionCode: string): string {
  return `AttendAI ${sessionCode}`;
}

function estimateDistance(rssi: number, txPower: number): number {
  return Math.round(10 ** ((txPower - rssi) / 20) * 100) / 100;
}

function signPayload(
  sessionId: string,
  beaconName: string,
  rssiThreshold: number,
): string {
  const message = `${sessionId}:${beaconName}:${rssiThreshold}`;
  return createHmac("sha256", serverConfig.jwtSecret)
    .update(message)
    .digest("hex");
}

function matchesBeacon(
  deviceName: string | null | undefined,
  beaconName: string,
): boolean {
  if (!deviceName) return false;
  return deviceName.trim().toLowerCase() === beaconName.trim().toLowerCase();
}

function matchesTeacherSignal(
  deviceName: string | null | undefined,
  payload: Record<string, unknown> | null | undefined,
  beaconName: string,
): boolean {
  if (payload?.matched_service_uuid === true) {
    const reported = String(payload.service_uuid ?? "")
      .trim()
      .toLowerCase();
    const expected = serverConfig.bluetoothServiceUuid.trim().toLowerCase();
    if (reported && reported === expected) {
      return true;
    }
  }
  return matchesBeacon(deviceName, beaconName);
}

function eligibilityReason(
  rssiThreshold: number,
  matchedBeacon: boolean,
  rssi: number,
): string {
  if (!matchedBeacon) {
    return "Teacher Bluetooth beacon not found. Move closer and try again.";
  }
  if (rssi < rssiThreshold) {
    return "Teacher beacon detected but signal is below threshold";
  }
  return "Teacher beacon detected within the configured signal threshold";
}

async function requireTeacher(user: AuthUser) {
  if (!user.roles.includes("teacher") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Teacher access required");
  }
  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id },
    include: { user: true },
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
    include: { user: true, registeredDevices: true },
  });
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  return student;
}

async function loadSessionForTeacher(
  sessionId: string,
  teacherId: string,
): Promise<AttendanceSessionDetail | null> {
  return prisma.attendanceSession.findFirst({
    where: { id: sessionId, teacherId },
    include: SESSION_INCLUDE,
  });
}

async function loadActiveSessionForTeacher(
  teacherId: string,
): Promise<AttendanceSessionDetail | null> {
  return prisma.attendanceSession.findFirst({
    where: {
      teacherId,
      status: { in: ["ACTIVE", "PAUSED"] },
    },
    include: SESSION_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

async function loadSessionForStudent(
  sessionId: string,
  studentId: string,
): Promise<AttendanceSessionDetail | null> {
  return prisma.attendanceSession.findFirst({
    where: {
      id: sessionId,
      course: { enrollments: { some: { studentId } } },
    },
    include: SESSION_INCLUDE,
  });
}

function serializeDetectionEvent(detection: BluetoothDetectionRow) {
  return {
    id: detection.id,
    type: detection.eligible ? ("eligible" as const) : ("detected" as const),
    device_name: detection.deviceName ?? "Unknown device",
    student_name: detection.student?.user
      ? `${detection.student.user.firstName} ${detection.student.user.lastName}`
      : "Student",
    signal_strength: detection.rssi,
    timestamp: detection.createdAt.getTime(),
  };
}

function serializeStudentDevice(
  detection: BluetoothDetectionRow,
  threshold: number,
) {
  let status: "scanning" | "nearby" | "eligible" | "out-of-range" = "nearby";
  if (detection.eligible) {
    status = "eligible";
  } else if (detection.matchedBeacon && detection.rssi < threshold) {
    status = "out-of-range";
  }

  const student = detection.student;
  const name = student?.user
    ? `${student.user.firstName} ${student.user.lastName}`
    : "Student";

  return {
    id: detection.id,
    student_id: student?.id ?? "",
    name,
    roll_number: student?.rollNumber ?? "",
    photo_url: student?.user?.avatarUrl ?? null,
    device_name: detection.deviceName ?? "Unknown device",
    status,
    signal_strength: detection.rssi,
    eligibility_status: detection.eligible
      ? ("ELIGIBLE" as const)
      : ("NOT_ELIGIBLE" as const),
    last_seen_at: detection.createdAt.getTime(),
  };
}

function serializeNearbyDevice(detection: BluetoothDetectionRow) {
  return {
    id: detection.id,
    name: detection.deviceName ?? "Unknown device",
    rssi: detection.rssi,
    distance: detection.estimatedDistanceMeters ?? 0,
    last_ping: detection.createdAt.getTime(),
  };
}

function buildSignalHistory(detections: BluetoothDetectionRow[]) {
  const buckets = new Map<string, { rssi: number[]; devices: Set<string> }>();
  for (const detection of detections.slice(0, 40)) {
    const key = detection.createdAt.toISOString().slice(11, 16);
    const bucket = buckets.get(key) ?? { rssi: [], devices: new Set<string>() };
    bucket.rssi.push(detection.rssi);
    bucket.devices.add(detection.studentId);
    buckets.set(key, bucket);
  }

  return Array.from(buckets.entries()).map(([time, bucket]) => ({
    time,
    avg_signal: Math.round(
      bucket.rssi.reduce((sum, value) => sum + value, 0) / bucket.rssi.length,
    ),
    peak_signal: Math.max(...bucket.rssi),
    devices: bucket.devices.size,
  }));
}

export function serializeTeacherSummary(session: AttendanceSessionDetail) {
  const bluetoothSession = session.bluetoothSession;
  const recentCutoff =
    Date.now() - serverConfig.bluetoothFreshDetectionSeconds * 1000;
  const detections = bluetoothSession?.detections ?? [];

  const latestByStudent = new Map<string, BluetoothDetectionRow>();
  for (const detection of detections) {
    const existing = latestByStudent.get(detection.studentId);
    if (!existing || detection.createdAt > existing.createdAt) {
      latestByStudent.set(detection.studentId, detection);
    }
  }

  const fresh = Array.from(latestByStudent.values()).filter(
    (detection) => detection.createdAt.getTime() >= recentCutoff,
  );
  const connected = fresh.filter((detection) => detection.eligible);
  const nearby = fresh.filter((detection) => detection.matchedBeacon);
  const threshold =
    bluetoothSession?.rssiThreshold ??
    serverConfig.bluetoothRssiThresholdDefault;

  const teacherUser = session.teacher?.user;

  return {
    attendance_session_id: session.id,
    attendance_session_code: session.sessionCode,
    class_name: session.course?.name ?? "",
    subject_name: session.subject?.name ?? "",
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    status: (bluetoothSession?.status ?? "IDLE") as
      "IDLE" | "ACTIVE" | "STOPPED",
    beacon_name:
      bluetoothSession?.beaconName ?? defaultBeaconName(session.sessionCode),
    service_uuid: serverConfig.bluetoothServiceUuid,
    session_uuid: bluetoothSession?.sessionUuid ?? "",
    rssi_threshold: threshold,
    tx_power: bluetoothSession?.txPower ?? serverConfig.bluetoothDefaultTxPower,
    range_meters:
      bluetoothSession?.rangeMeters ?? serverConfig.bluetoothDefaultRangeMeters,
    connected_students: connected.length,
    nearby_students: nearby.length,
    expected_students: session.expectedCount,
    average_rssi:
      connected.length > 0
        ? Math.round(
            connected.reduce((sum, item) => sum + item.rssi, 0) /
              connected.length,
          )
        : null,
    broadcast_started_at:
      bluetoothSession?.broadcastStartedAt?.toISOString() ?? null,
    events: [...detections]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 12)
      .map(serializeDetectionEvent),
    student_devices: [...fresh]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((detection) => serializeStudentDevice(detection, threshold)),
    nearby_devices: [...nearby]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(serializeNearbyDevice),
    signal_history: buildSignalHistory(detections),
  };
}

export function serializeStudentStatus(
  session: AttendanceSessionDetail,
  studentId: string,
) {
  const bluetoothSession = session.bluetoothSession;
  if (!bluetoothSession) {
    return {
      attendance_session_id: session.id,
      beacon_name: defaultBeaconName(session.sessionCode),
      service_uuid: serverConfig.bluetoothServiceUuid,
      session_uuid: "",
      status: "IDLE" as const,
      eligibility_status: "NOT_ELIGIBLE" as const,
      rssi_threshold: serverConfig.bluetoothRssiThresholdDefault,
      tx_power: serverConfig.bluetoothDefaultTxPower,
      range_meters: serverConfig.bluetoothDefaultRangeMeters,
      device_name: null,
      rssi: null,
      estimated_distance_meters: null,
      reason: "Teacher has not started Bluetooth eligibility yet",
      detected_at: null,
      bluetooth_verified: false,
      bluetooth_verified_at: null,
      signal_strength: null,
      verification_method: null,
    };
  }

  const latest = bluetoothSession.detections.find(
    (detection) => detection.studentId === studentId,
  );

  if (!latest) {
    return {
      attendance_session_id: session.id,
      beacon_name: bluetoothSession.beaconName,
      service_uuid: serverConfig.bluetoothServiceUuid,
      session_uuid: bluetoothSession.sessionUuid,
      status: bluetoothSession.status as "IDLE" | "ACTIVE" | "STOPPED",
      eligibility_status: "NOT_ELIGIBLE" as const,
      rssi_threshold: bluetoothSession.rssiThreshold,
      tx_power: bluetoothSession.txPower,
      range_meters: bluetoothSession.rangeMeters,
      device_name: null,
      rssi: null,
      estimated_distance_meters: null,
      reason: "Scanning for teacher beacon",
      detected_at: null,
      bluetooth_verified: false,
      bluetooth_verified_at: null,
      signal_strength: null,
      verification_method: null,
    };
  }

  return {
    attendance_session_id: session.id,
    beacon_name: bluetoothSession.beaconName,
    service_uuid: serverConfig.bluetoothServiceUuid,
    session_uuid: bluetoothSession.sessionUuid,
    status: bluetoothSession.status as "IDLE" | "ACTIVE" | "STOPPED",
    eligibility_status: latest.eligible
      ? ("ELIGIBLE" as const)
      : ("NOT_ELIGIBLE" as const),
    rssi_threshold: bluetoothSession.rssiThreshold,
    tx_power: bluetoothSession.txPower,
    range_meters: bluetoothSession.rangeMeters,
    device_name: latest.deviceName,
    rssi: latest.rssi,
    estimated_distance_meters: latest.estimatedDistanceMeters,
    reason: latest.reason,
    detected_at: latest.createdAt.toISOString(),
    bluetooth_verified: latest.eligible,
    bluetooth_verified_at: latest.eligible
      ? latest.createdAt.toISOString()
      : null,
    signal_strength: latest.rssi,
    verification_method: latest.eligible ? "BLUETOOTH" : null,
  };
}

export async function getTeacherStatus(user: AuthUser, sessionId?: string) {
  const teacher = await requireTeacher(user);
  const session = sessionId
    ? await loadSessionForTeacher(sessionId, teacher.id)
    : await loadActiveSessionForTeacher(teacher.id);

  if (!session) {
    throw new NotFoundError("No active attendance session found");
  }

  return serializeTeacherSummary(session);
}

export async function startSession(
  user: AuthUser,
  input: {
    sessionId: string;
    beaconName?: string | null;
    rssiThreshold?: number | null;
    txPower?: number | null;
    rangeMeters?: number | null;
  },
) {
  const teacher = await requireTeacher(user);
  const session = await loadSessionForTeacher(input.sessionId, teacher.id);
  if (!session) {
    throw new NotFoundError("Attendance session not found");
  }
  if (session.status !== "ACTIVE") {
    throw new ValidationError(
      "Bluetooth eligibility requires an active attendance session",
    );
  }

  const beaconName =
    input.beaconName?.trim() || defaultBeaconName(session.sessionCode);
  const rssiThreshold =
    input.rssiThreshold ?? serverConfig.bluetoothRssiThresholdDefault;
  const txPower = input.txPower ?? serverConfig.bluetoothDefaultTxPower;
  const rangeMeters =
    input.rangeMeters ?? serverConfig.bluetoothDefaultRangeMeters;
  const payloadSignature = signPayload(session.id, beaconName, rssiThreshold);
  const now = new Date();
  const nonceExpiresAt = new Date(
    now.getTime() + serverConfig.bluetoothNonceTtlSeconds * 1000,
  );

  await prisma.bluetoothSession.upsert({
    where: { sessionId: session.id },
    create: {
      institutionId: session.institutionId,
      sessionId: session.id,
      status: "ACTIVE",
      beaconName,
      sessionUuid: randomUUID(),
      nonce: randomBytes(16).toString("hex"),
      nonceExpiresAt,
      payloadSignature,
      rssiThreshold,
      txPower,
      rangeMeters,
      broadcastStartedAt: now,
      broadcastEndedAt: null,
    },
    update: {
      status: "ACTIVE",
      beaconName,
      sessionUuid: randomUUID(),
      nonce: randomBytes(16).toString("hex"),
      nonceExpiresAt,
      payloadSignature,
      rssiThreshold,
      txPower,
      rangeMeters,
      broadcastStartedAt: now,
      broadcastEndedAt: null,
    },
  });

  const refreshed = await loadSessionForTeacher(session.id, teacher.id);
  if (!refreshed) {
    throw new NotFoundError("Attendance session not found");
  }
  return serializeTeacherSummary(refreshed);
}

export async function stopSession(user: AuthUser, sessionId: string) {
  const teacher = await requireTeacher(user);
  const session = await loadSessionForTeacher(sessionId, teacher.id);
  if (!session?.bluetoothSession) {
    throw new NotFoundError("Bluetooth session not found");
  }

  await prisma.bluetoothSession.update({
    where: { id: session.bluetoothSession.id },
    data: {
      status: "STOPPED",
      broadcastEndedAt: new Date(),
    },
  });

  const refreshed = await loadSessionForTeacher(sessionId, teacher.id);
  if (!refreshed) {
    throw new NotFoundError("Attendance session not found");
  }
  return serializeTeacherSummary(refreshed);
}

export async function reportDetection(user: AuthUser, input: DetectionInput) {
  const student = await requireStudent(user);
  const session = await loadSessionForStudent(input.sessionId, student.id);
  if (!session) {
    throw new NotFoundError("Attendance session not found");
  }

  const bluetoothSession = session.bluetoothSession;
  if (!bluetoothSession || bluetoothSession.status !== "ACTIVE") {
    throw new ValidationError(
      "Bluetooth eligibility is not active for this session",
    );
  }
  if (session.status !== "ACTIVE") {
    throw new ValidationError("Attendance session is not active");
  }

  const enrolled = await prisma.enrollment.findUnique({
    where: {
      courseId_studentId: { courseId: session.courseId, studentId: student.id },
    },
  });
  if (!enrolled) {
    throw new ForbiddenError("Student is not enrolled in this class");
  }

  const matchedBeacon = matchesTeacherSignal(
    input.deviceName,
    input.payload ?? undefined,
    bluetoothSession.beaconName,
  );
  const effectiveTxPower =
    input.txPower ??
    bluetoothSession.txPower ??
    serverConfig.bluetoothDefaultTxPower;
  const distance =
    input.estimatedDistanceMeters ??
    estimateDistance(input.rssi, effectiveTxPower);
  const eligible =
    matchedBeacon &&
    input.rssi >= bluetoothSession.rssiThreshold &&
    session.status === "ACTIVE";
  const reason = eligibilityReason(
    bluetoothSession.rssiThreshold,
    matchedBeacon,
    input.rssi,
  );
  const detectedAt = input.detectedAt ? new Date(input.detectedAt) : new Date();

  await prisma.bluetoothDetection.create({
    data: {
      bluetoothSessionId: bluetoothSession.id,
      attendanceSessionId: session.id,
      studentId: student.id,
      deviceName: input.deviceName ?? null,
      deviceIdentifier: input.deviceIdentifier ?? null,
      rssi: input.rssi,
      txPower: effectiveTxPower,
      estimatedDistanceMeters: distance,
      matchedBeacon,
      eligible,
      reason,
      payload: (input.payload ?? undefined) as
        Prisma.InputJsonValue | undefined,
      createdAt: detectedAt,
    },
  });

  const refreshed = await loadSessionForStudent(input.sessionId, student.id);
  if (!refreshed) {
    throw new NotFoundError("Attendance session not found");
  }
  return serializeStudentStatus(refreshed, student.id);
}

export async function getStudentStatus(user: AuthUser, sessionId: string) {
  const student = await requireStudent(user);
  const session = await loadSessionForStudent(sessionId, student.id);
  if (!session) {
    throw new NotFoundError("Attendance session not found");
  }
  return serializeStudentStatus(session, student.id);
}
