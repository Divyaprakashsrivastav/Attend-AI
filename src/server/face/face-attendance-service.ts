import { createHmac, timingSafeEqual } from "crypto";

import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import { sessionDetailInclude } from "@/server/attendance/types";
import { serverConfig } from "@/server/config";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import { compareFaceTemplate } from "@/server/face/face-template";
import type {
  AttendanceMarkPayload,
  AttendanceMarkReceipt,
  FaceVerificationPayload,
  FaceVerificationResponse,
  FaceVerificationStatus,
} from "@/types/attendance-session-live";

const TOKEN_TTL_SECONDS = 120;
const MIN_CONFIDENCE = 0.65;
const MIN_BRIGHTNESS = 35;
const MIN_FACE_AREA_RATIO = 0.08;

function requireStudent(user: AuthUser) {
  if (!user.roles.includes("student") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Student access required");
  }
}

async function getStudent(user: AuthUser) {
  requireStudent(user);
  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    include: { user: true },
  });
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  return student;
}

function requireRegisteredFace(student: {
  faceRegistered: boolean;
  faceEmbedding: unknown;
}): Record<string, unknown> {
  if (!student.faceRegistered || !student.faceEmbedding) {
    throw new ValidationError("Face registration required before verification");
  }
  if (
    typeof student.faceEmbedding !== "object" ||
    student.faceEmbedding === null
  ) {
    throw new ValidationError(
      "Stored face registration is invalid. Please register again.",
    );
  }
  return student.faceEmbedding as Record<string, unknown>;
}

async function getStudentSession(sessionId: string, studentId: string) {
  const session = await prisma.attendanceSession.findFirst({
    where: {
      id: sessionId,
      course: { enrollments: { some: { studentId } } },
    },
    include: sessionDetailInclude,
  });
  if (!session) {
    throw new NotFoundError("Attendance session not found");
  }
  return session;
}

function ensureSessionMarkable(session: {
  status: string;
  expiresAt: Date | null;
}) {
  if (session.status !== "ACTIVE") {
    throw new ValidationError("Session expired");
  }
  if (session.expiresAt && session.expiresAt <= new Date()) {
    throw new ValidationError("Session expired");
  }
}

async function ensureNotAlreadyMarked(sessionId: string, studentId: string) {
  const existing = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
  });
  if (existing) {
    throw new ConflictError("Attendance already submitted");
  }
}

async function requireBluetoothVerified(sessionId: string, studentId: string) {
  const bluetoothSession = await prisma.bluetoothSession.findUnique({
    where: { sessionId },
  });
  if (!bluetoothSession) {
    throw new ValidationError("Bluetooth verification required");
  }

  const latest = await prisma.bluetoothDetection.findFirst({
    where: {
      bluetoothSessionId: bluetoothSession.id,
      studentId,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest || !latest.eligible) {
    throw new ValidationError("Bluetooth verification required");
  }

  return latest;
}

function createVerificationToken(input: {
  sessionId: string;
  studentId: string;
  provider: string;
  expiresAt: Date;
}): string {
  const payload = JSON.stringify({
    session_id: input.sessionId,
    student_id: input.studentId,
    provider: input.provider.toUpperCase(),
    exp: Math.floor(input.expiresAt.getTime() / 1000),
  });

  const encoded = Buffer.from(payload, "utf8")
    .toString("base64url")
    .replace(/=+$/g, "");
  const signature = createHmac("sha256", serverConfig.jwtSecret)
    .update(payload)
    .digest("hex");
  return `${encoded}.${signature}`;
}

function validateVerificationToken(
  token: string,
  input: { sessionId: string; studentId: string; provider: string },
) {
  const [encoded, signature] = token.split(".", 2);
  if (!encoded || !signature) {
    throw new ValidationError("Invalid face verification token");
  }

  const padded = encoded + "=".repeat((4 - (encoded.length % 4)) % 4);
  let payloadJson: string;
  try {
    payloadJson = Buffer.from(padded, "base64url").toString("utf8");
  } catch {
    throw new ValidationError("Invalid face verification token");
  }

  const expectedSignature = createHmac("sha256", serverConfig.jwtSecret)
    .update(payloadJson)
    .digest("hex");
  const sigBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expectedSignature, "utf8");
  if (
    sigBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    throw new ValidationError("Invalid face verification token");
  }

  const payload = JSON.parse(payloadJson) as {
    session_id?: string;
    student_id?: string;
    provider?: string;
    exp?: number;
  };

  if (payload.session_id !== input.sessionId) {
    throw new ValidationError(
      "Face verification token does not match this session",
    );
  }
  if (payload.student_id !== input.studentId) {
    throw new ValidationError(
      "Face verification token does not match this student",
    );
  }
  if (payload.provider !== input.provider.toUpperCase()) {
    throw new ValidationError("Face verification token provider mismatch");
  }
  if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new ValidationError("Face verification token expired");
  }
}

async function verifyFaceCapture(
  payload: FaceVerificationPayload,
  registeredTemplate: Record<string, unknown>,
): Promise<{
  verified: boolean;
  status: FaceVerificationStatus;
  message: string;
  provider: string;
  similarityScore: number | null;
  similarityThreshold: number | null;
  capturedAt: Date;
}> {
  const capturedAt = payload.captured_at
    ? new Date(payload.captured_at)
    : new Date();
  const provider = payload.provider.toUpperCase() || "MEDIAPIPE";

  if (payload.face_count <= 0) {
    return {
      verified: false,
      status: "FACE_NOT_FOUND",
      message: "Face not found. Please position your face inside the frame.",
      provider,
      similarityScore: null,
      similarityThreshold: null,
      capturedAt,
    };
  }

  if (payload.face_count > 1) {
    return {
      verified: false,
      status: "MULTIPLE_FACES_DETECTED",
      message: "Multiple faces detected. Only one face should be visible.",
      provider,
      similarityScore: null,
      similarityThreshold: null,
      capturedAt,
    };
  }

  if (
    payload.brightness_score !== undefined &&
    payload.brightness_score !== null &&
    payload.brightness_score < MIN_BRIGHTNESS
  ) {
    return {
      verified: false,
      status: "LIGHTING_TOO_DARK",
      message: "Lighting is too dark. Please move to a brighter area.",
      provider,
      similarityScore: null,
      similarityThreshold: null,
      capturedAt,
    };
  }

  if (
    payload.detection_confidence === undefined ||
    payload.detection_confidence === null ||
    payload.detection_confidence < MIN_CONFIDENCE
  ) {
    return {
      verified: false,
      status: "LOW_CONFIDENCE",
      message:
        "Low confidence detection. Please look directly at the camera and try again.",
      provider,
      similarityScore: null,
      similarityThreshold: null,
      capturedAt,
    };
  }

  if (
    payload.face_area_ratio === undefined ||
    payload.face_area_ratio === null ||
    payload.face_area_ratio < MIN_FACE_AREA_RATIO
  ) {
    return {
      verified: false,
      status: "MOVE_CLOSER",
      message:
        "Move closer to the camera so your face fills more of the frame.",
      provider,
      similarityScore: null,
      similarityThreshold: null,
      capturedAt,
    };
  }

  if (!payload.image_data_url) {
    throw new ValidationError("Live face capture is required for verification");
  }

  const comparison = await compareFaceTemplate(
    registeredTemplate,
    payload.image_data_url,
    payload.bounding_box ?? null,
  );

  if (!comparison.matched) {
    return {
      verified: false,
      status: "FACE_MISMATCH",
      message:
        "Live face does not match the registered student profile. Please align your face and try again.",
      provider,
      similarityScore: comparison.similarity_score,
      similarityThreshold: comparison.similarity_threshold,
      capturedAt,
    };
  }

  return {
    verified: true,
    status: "VERIFICATION_SUCCESS",
    message: "Face verification succeeded.",
    provider,
    similarityScore: comparison.similarity_score,
    similarityThreshold: comparison.similarity_threshold,
    capturedAt,
  };
}

function needsBluetooth(verificationMethod: string): boolean {
  return ["BLUETOOTH", "BLUETOOTH_FACE"].includes(
    verificationMethod.toUpperCase(),
  );
}

export async function verifyFace(
  user: AuthUser,
  payload: FaceVerificationPayload,
): Promise<FaceVerificationResponse> {
  const student = await getStudent(user);
  const registeredTemplate = requireRegisteredFace(student);
  const session = await getStudentSession(payload.session_id, student.id);
  ensureSessionMarkable(session);
  await ensureNotAlreadyMarked(session.id, student.id);

  const bluetoothVerified = needsBluetooth(session.verificationMethod)
    ? Boolean(await requireBluetoothVerified(session.id, student.id))
    : true;

  const result = await verifyFaceCapture(payload, registeredTemplate);

  let verificationToken: string | null = null;
  let verificationExpiresAt: string | null = null;
  if (result.verified) {
    const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000);
    verificationToken = createVerificationToken({
      sessionId: session.id,
      studentId: student.id,
      provider: result.provider,
      expiresAt,
    });
    verificationExpiresAt = expiresAt.toISOString();
  }

  return {
    session_id: session.id,
    session_code: session.sessionCode,
    verified: result.verified,
    status: result.status,
    message: result.message,
    provider: result.provider,
    bluetooth_verified: bluetoothVerified,
    verification_token: verificationToken,
    verification_expires_at: verificationExpiresAt,
    face_count: payload.face_count,
    detection_confidence: payload.detection_confidence ?? null,
    brightness_score: payload.brightness_score ?? null,
    face_area_ratio: payload.face_area_ratio ?? null,
    similarity_score: result.similarityScore,
    similarity_threshold: result.similarityThreshold,
  };
}

export async function markAttendance(
  user: AuthUser,
  payload: AttendanceMarkPayload,
  meta?: {
    userAgent?: string | null;
    ipAddress?: string | null;
  },
): Promise<AttendanceMarkReceipt> {
  const student = await getStudent(user);
  const registeredTemplate = requireRegisteredFace(student);
  const session = await getStudentSession(payload.session_id, student.id);
  ensureSessionMarkable(session);
  await ensureNotAlreadyMarked(session.id, student.id);

  const bluetoothDetection = needsBluetooth(session.verificationMethod)
    ? await requireBluetoothVerified(session.id, student.id)
    : null;

  validateVerificationToken(payload.verification_token, {
    sessionId: session.id,
    studentId: student.id,
    provider: payload.provider,
  });

  const result = await verifyFaceCapture(payload, registeredTemplate);
  if (!result.verified) {
    throw new ValidationError(result.message);
  }

  const verifiedAt = result.capturedAt;
  const verificationPayload = {
    source: "face_verification_mark",
    verification_chain: {
      bluetooth: Boolean(bluetoothDetection),
      face: true,
    },
    bluetooth: bluetoothDetection
      ? {
          verified: true,
          verified_at: bluetoothDetection.createdAt.toISOString(),
          device_name: bluetoothDetection.deviceName,
          signal_strength: bluetoothDetection.rssi,
          reason: bluetoothDetection.reason,
        }
      : null,
    face: {
      provider: result.provider,
      status: result.status,
      message: result.message,
      face_count: payload.face_count,
      detection_confidence: payload.detection_confidence,
      brightness_score: payload.brightness_score,
      face_area_ratio: payload.face_area_ratio,
      captured_at: verifiedAt.toISOString(),
      similarity_score: result.similarityScore,
      similarity_threshold: result.similarityThreshold,
    },
    risk_inputs: {
      device_fingerprint: payload.device_fingerprint,
      browser: payload.browser,
      operating_system: payload.operating_system,
      ip_address: meta?.ipAddress,
      user_agent: meta?.userAgent,
    },
  };

  const studentUser = student.user;
  const studentName = studentUser
    ? `${studentUser.firstName} ${studentUser.lastName}`
    : "Student";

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
        verificationMethod: needsBluetooth(session.verificationMethod)
          ? "BLUETOOTH_FACE"
          : "FACE",
        verifiedAt,
        joinedAt: verifiedAt,
        studentName,
        rollNumber: student.rollNumber,
        verificationPayload,
      },
    });

    await tx.attendanceSession.update({
      where: { id: session.id },
      data: { presentCount: { increment: 1 } },
    });

    await tx.sessionEvent.create({
      data: {
        sessionId: session.id,
        eventType: "FACE_VERIFIED",
        title: "Face verified",
        description: `${studentName} passed face verification`,
        studentName,
      },
    });

    await tx.sessionEvent.create({
      data: {
        sessionId: session.id,
        eventType: "ATTENDANCE_MARKED",
        title: "Attendance marked",
        description: `${studentName} marked present via face verification`,
        studentName,
      },
    });

    return created;
  });

  const teacherUser = session.teacher?.user;
  const verificationMethod = needsBluetooth(session.verificationMethod)
    ? "BLUETOOTH_FACE"
    : "FACE";

  return {
    attendance_id: record.id,
    session_id: session.id,
    session_code: session.sessionCode,
    student_id: student.id,
    student_name: studentName,
    teacher_id: session.teacherId,
    teacher_name: teacherUser
      ? `${teacherUser.firstName} ${teacherUser.lastName}`
      : "",
    class_id: session.courseId,
    class_name: session.course?.name ?? "",
    subject_name: session.subject?.name ?? "",
    status: "PRESENT",
    marked_at: verifiedAt.toISOString(),
    verification_method: verificationMethod,
    bluetooth_verified: Boolean(bluetoothDetection),
    face_verified: true,
    date: verifiedAt.toISOString().slice(0, 10),
    time: verifiedAt.toISOString().slice(11, 19),
  };
}
