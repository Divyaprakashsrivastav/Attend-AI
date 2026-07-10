import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import {
  generateFaceTemplate,
  type FaceRegistrationCapture,
} from "@/server/face/face-template";
import type {
  DeviceRegisterPayload,
  StudentFaceRegisterPayload,
  StudentFaceStatus,
  StudentProfile,
  StudentProfileUpdate,
} from "@/types/student-profile";

const REQUIRED_FACE_ANGLES = ["front", "left", "right", "up", "down"] as const;

async function getStudentRow(userId: string) {
  return prisma.student.findUnique({
    where: { userId },
    include: {
      user: true,
      registeredDevices: true,
    },
  });
}

function requireStudent(user: AuthUser) {
  if (!user.roles.includes("student") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Student access required");
  }
}

function toProfile(
  student: NonNullable<Awaited<ReturnType<typeof getStudentRow>>>,
  institutionName: string,
): StudentProfile {
  const user = student.user;
  const deviceRegistered = student.registeredDevices.some(
    (device) => device.isActive,
  );

  return {
    student_id: student.id,
    user_id: user.id,
    email: user.email,
    first_name: user.firstName,
    last_name: user.lastName,
    full_name: `${user.firstName} ${user.lastName}`,
    institution_name: institutionName,
    roll_number: student.rollNumber,
    phone: user.phone,
    avatar_url: user.avatarUrl,
    department: student.department,
    semester: student.semester,
    section: student.section,
    batch: student.batch,
    emergency_contact_name: student.emergencyContactName,
    emergency_contact_phone: student.emergencyContactPhone,
    onboarding_completed: student.onboardingCompleted,
    profile_completed: student.profileCompleted,
    face_registered: student.faceRegistered,
    face_registered_at: student.faceRegisteredAt?.toISOString() ?? null,
    device_registered: deviceRegistered,
  };
}

function isProfileComplete(
  values: {
    phone?: string | null;
    department?: string | null;
    semester?: number | null;
    section?: string | null;
    batch?: string | null;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
  },
  current: StudentProfile | null,
): boolean {
  const phone = values.phone !== undefined ? values.phone : current?.phone;
  const department =
    values.department !== undefined ? values.department : current?.department;
  const semester =
    values.semester !== undefined ? values.semester : current?.semester;
  const section =
    values.section !== undefined ? values.section : current?.section;
  const batch = values.batch !== undefined ? values.batch : current?.batch;
  const emergencyName =
    values.emergencyContactName !== undefined
      ? values.emergencyContactName
      : current?.emergency_contact_name;
  const emergencyPhone =
    values.emergencyContactPhone !== undefined
      ? values.emergencyContactPhone
      : current?.emergency_contact_phone;

  return Boolean(
    phone &&
    department &&
    semester !== null &&
    semester !== undefined &&
    section &&
    batch &&
    emergencyName &&
    emergencyPhone,
  );
}

function onboardingMissingFields(profile: StudentProfile): string[] {
  const missing: string[] = [];
  if (!profile.phone) missing.push("phone");
  if (!profile.department) missing.push("department");
  if (profile.semester === null) missing.push("semester");
  if (!profile.section) missing.push("section");
  if (!profile.batch) missing.push("batch");
  if (!profile.emergency_contact_name) missing.push("emergency contact name");
  if (!profile.emergency_contact_phone) missing.push("emergency contact phone");
  if (!profile.device_registered) missing.push("device registration");
  return missing;
}

export async function getProfile(user: AuthUser): Promise<StudentProfile> {
  requireStudent(user);
  const student = await getStudentRow(user.id);
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  const institution = await prisma.institution.findUnique({
    where: { id: student.institutionId },
    select: { name: true },
  });
  return toProfile(student, institution?.name ?? "");
}

export async function updateProfile(
  user: AuthUser,
  payload: StudentProfileUpdate,
): Promise<StudentProfile> {
  requireStudent(user);

  if (payload.avatar_url && payload.avatar_url.length > 500_000) {
    throw new ValidationError("Profile photo is too large");
  }

  const existing = await getProfile(user);
  const profileCompleted = isProfileComplete(
    {
      phone: payload.phone,
      department: payload.department,
      semester: payload.semester,
      section: payload.section,
      batch: payload.batch,
      emergencyContactName: payload.emergency_contact_name,
      emergencyContactPhone: payload.emergency_contact_phone,
    },
    existing,
  );

  await prisma.student.update({
    where: { userId: user.id },
    data: {
      department:
        payload.department !== undefined
          ? payload.department?.trim() || null
          : undefined,
      semester: payload.semester !== undefined ? payload.semester : undefined,
      section:
        payload.section !== undefined
          ? payload.section?.trim() || null
          : undefined,
      batch:
        payload.batch !== undefined ? payload.batch?.trim() || null : undefined,
      emergencyContactName:
        payload.emergency_contact_name !== undefined
          ? payload.emergency_contact_name?.trim() || null
          : undefined,
      emergencyContactPhone:
        payload.emergency_contact_phone !== undefined
          ? payload.emergency_contact_phone?.trim() || null
          : undefined,
      ...(payload.face_registered !== undefined &&
      payload.face_registered !== null
        ? { faceRegistered: payload.face_registered }
        : {}),
      profileCompleted,
      user: {
        update: {
          phone:
            payload.phone !== undefined
              ? payload.phone?.trim() || null
              : undefined,
          avatarUrl:
            payload.avatar_url !== undefined
              ? payload.avatar_url || null
              : undefined,
        },
      },
    },
  });

  return getProfile(user);
}

export async function registerDevice(
  user: AuthUser,
  payload: DeviceRegisterPayload,
): Promise<StudentProfile> {
  requireStudent(user);

  const fingerprint = payload.fingerprint.trim().toLowerCase();
  if (!fingerprint || fingerprint.length < 16) {
    throw new ValidationError("Invalid device fingerprint");
  }

  const student = await getStudentRow(user.id);
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }

  await prisma.registeredDevice.upsert({
    where: {
      studentId_fingerprint: {
        studentId: student.id,
        fingerprint,
      },
    },
    create: {
      studentId: student.id,
      fingerprint,
      browser: payload.browser,
      platform: payload.platform,
      userAgent: payload.user_agent ?? null,
      isActive: true,
    },
    update: {
      browser: payload.browser,
      platform: payload.platform,
      userAgent: payload.user_agent ?? null,
      isActive: true,
    },
  });

  return getProfile(user);
}

export async function completeOnboarding(
  user: AuthUser,
): Promise<StudentProfile> {
  requireStudent(user);
  const profile = await getProfile(user);
  const missing = onboardingMissingFields(profile);
  if (missing.length > 0) {
    throw new ValidationError(
      `Complete all onboarding steps before finishing: ${missing.join(", ")}`,
    );
  }

  await prisma.student.update({
    where: { userId: user.id },
    data: {
      onboardingCompleted: true,
      profileCompleted: true,
    },
  });

  return getProfile(user);
}

export async function getFaceStatus(
  user: AuthUser,
): Promise<StudentFaceStatus> {
  requireStudent(user);
  const student = await getStudentRow(user.id);
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }

  return {
    student_id: student.id,
    face_registered: student.faceRegistered,
    registered_at: student.faceRegisteredAt?.toISOString() ?? null,
  };
}

function normalizeCaptures(
  payload: StudentFaceRegisterPayload,
): FaceRegistrationCapture[] {
  if (payload.captures.length !== REQUIRED_FACE_ANGLES.length) {
    throw new ValidationError(
      "Capture all required face angles before registering",
    );
  }

  const seenAngles = new Set<string>();
  const normalized: FaceRegistrationCapture[] = [];

  for (const rawCapture of payload.captures) {
    const angle = String(rawCapture.angle ?? "")
      .trim()
      .toLowerCase();
    if (
      !REQUIRED_FACE_ANGLES.includes(
        angle as (typeof REQUIRED_FACE_ANGLES)[number],
      )
    ) {
      throw new ValidationError(
        `Unsupported capture angle: ${angle || "unknown"}`,
      );
    }
    if (seenAngles.has(angle)) {
      throw new ValidationError(`Duplicate capture angle: ${angle}`);
    }
    seenAngles.add(angle);

    if (rawCapture.face_count <= 0) {
      throw new ValidationError(`No face detected for ${angle} capture`);
    }
    if (rawCapture.face_count > 1) {
      throw new ValidationError(`Multiple faces detected for ${angle} capture`);
    }

    const confidence = rawCapture.detection_confidence;
    if (confidence !== null && confidence !== undefined && confidence < 0.5) {
      throw new ValidationError(
        `Low confidence face detection for ${angle} capture`,
      );
    }

    const imageDataUrl = String(rawCapture.image_data_url ?? "").trim();
    if (!imageDataUrl.startsWith("data:image/")) {
      throw new ValidationError(`Invalid image capture for ${angle}`);
    }

    let capturedAt: Date | null = null;
    if (rawCapture.captured_at) {
      capturedAt = new Date(rawCapture.captured_at);
    }

    normalized.push({
      angle,
      imageDataUrl,
      faceCount: rawCapture.face_count,
      detectionConfidence: confidence ?? null,
      capturedAt,
      boundingBox: rawCapture.bounding_box ?? null,
    });
  }

  const missing = REQUIRED_FACE_ANGLES.filter(
    (angle) => !seenAngles.has(angle),
  );
  if (missing.length > 0) {
    throw new ValidationError(`Missing face captures: ${missing.join(", ")}`);
  }

  return normalized;
}

export async function registerFace(
  user: AuthUser,
  payload: StudentFaceRegisterPayload,
): Promise<StudentFaceStatus> {
  requireStudent(user);
  const captures = normalizeCaptures(payload);
  const faceTemplate = await generateFaceTemplate(captures);
  const registeredAt = new Date();

  const student = await prisma.student.update({
    where: { userId: user.id },
    data: {
      faceRegistered: true,
      faceRegisteredAt: registeredAt,
      faceEmbedding: faceTemplate as Prisma.InputJsonValue,
    },
  });

  return {
    student_id: student.id,
    face_registered: student.faceRegistered,
    registered_at: student.faceRegisteredAt?.toISOString() ?? null,
  };
}
