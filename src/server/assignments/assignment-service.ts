import { createHash } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { serverConfig } from "@/server/config";
import type { AuthUser } from "@/server/auth/types";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import type {
  AssignmentFormValues,
  AssignmentStatus,
  AssignmentSubmission,
  StudentAssignment,
  TeacherAssignment,
} from "@/types/assignments";

type AssignmentWithRelations = Prisma.AssignmentGetPayload<{
  include: {
    course: true;
    submissions: { include: { analysis: true } };
  };
}>;

type SubmissionWithRelations = Prisma.AssignmentSubmissionGetPayload<{
  include: { analysis: true; assignment: { include: { course: true } } };
}>;

interface AssignmentMetadata {
  instructions?: string | null;
  similarity_threshold?: number;
  accepted_formats?: string;
  teacher_id?: string;
}

function asMetadata(value: unknown): AssignmentMetadata {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as AssignmentMetadata;
  }
  return {};
}

function asSubmissionMetadata(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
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
    include: { user: true },
  });
  if (!student) {
    throw new NotFoundError("Student profile not found");
  }
  return student;
}

function parseAssignmentStatus(status: string): AssignmentStatus {
  const normalized = status.toUpperCase().trim();
  if (!["DRAFT", "PUBLISHED", "CLOSED"].includes(normalized)) {
    throw new ValidationError("Invalid assignment status");
  }
  return normalized as AssignmentStatus;
}

function serializeTeacherAssignment(
  assignment: AssignmentWithRelations,
): TeacherAssignment {
  const meta = asMetadata(assignment.metadata);
  const analyzed = assignment.submissions.filter(
    (item) => item.status === "ANALYZED",
  ).length;
  const flagged = assignment.submissions.filter(
    (item) => item.status === "FLAGGED",
  ).length;

  return {
    id: assignment.id,
    course_id: assignment.courseId,
    class_name: assignment.course?.name ?? "",
    class_code: assignment.course?.code ?? "",
    title: assignment.title,
    description: assignment.description || null,
    instructions: meta.instructions ?? null,
    due_at: assignment.dueAt?.toISOString() ?? null,
    status: assignment.status as AssignmentStatus,
    similarity_threshold: meta.similarity_threshold ?? 0.9,
    max_points: (meta as { max_points?: number | null }).max_points ?? null,
    total_submissions: assignment.submissions.length,
    analyzed_submissions: analyzed,
    flagged_submissions: flagged,
    created_at: assignment.createdAt.toISOString(),
  };
}

function serializeSubmission(
  submission: SubmissionWithRelations,
  student?: {
    rollNumber: string;
    user: { firstName: string; lastName: string };
  },
): AssignmentSubmission {
  const meta = asSubmissionMetadata(submission.metadata);
  const studentName =
    (meta.student_name as string | undefined) ??
    (student
      ? `${student.user.firstName} ${student.user.lastName}`
      : "Student");
  const rollNumber =
    (meta.roll_number as string | undefined) ?? student?.rollNumber ?? "";

  return {
    id: submission.id,
    assignment_id: submission.assignmentId,
    student_id: submission.studentId,
    student_name: studentName,
    roll_number: rollNumber,
    status: submission.status as AssignmentSubmission["status"],
    attempt_count: Number(meta.attempt_count ?? 1),
    original_filenames: Array.isArray(meta.original_filenames)
      ? (meta.original_filenames as string[])
      : submission.fileName
        ? [submission.fileName]
        : [],
    submitted_at: submission.submittedAt.toISOString(),
    page_count: Number(meta.page_count ?? 0),
    content_hash: String(meta.content_hash ?? ""),
    submission_notes:
      (meta.submission_notes as string | null | undefined) ?? null,
    analysis: null,
  };
}

function canResubmit(assignment: AssignmentWithRelations): boolean {
  if (assignment.status !== "PUBLISHED") return false;
  if (assignment.dueAt && assignment.dueAt < new Date()) return false;
  return true;
}

function serializeStudentAssignment(
  assignment: AssignmentWithRelations,
  submission: SubmissionWithRelations | null,
  teacherName: string,
): StudentAssignment {
  const meta = asMetadata(assignment.metadata);
  return {
    id: assignment.id,
    course_id: assignment.courseId,
    class_name: assignment.course?.name ?? "",
    class_code: assignment.course?.code ?? "",
    title: assignment.title,
    description: assignment.description || null,
    instructions: meta.instructions ?? null,
    due_at: assignment.dueAt?.toISOString() ?? null,
    status: assignment.status as AssignmentStatus,
    similarity_threshold: meta.similarity_threshold ?? 0.9,
    max_points: (meta as { max_points?: number | null }).max_points ?? null,
    teacher_name: teacherName,
    submission: submission ? serializeSubmission(submission) : null,
    can_resubmit: canResubmit(assignment),
    is_overdue: Boolean(assignment.dueAt && assignment.dueAt < new Date()),
  };
}

export async function listTeacherAssignments(
  user: AuthUser,
): Promise<TeacherAssignment[]> {
  const teacher = await requireTeacher(user);
  const assignments = await prisma.assignment.findMany({
    where: { teacherId: teacher.id },
    include: { course: true, submissions: { include: { analysis: true } } },
    orderBy: { createdAt: "desc" },
  });
  return assignments.map(serializeTeacherAssignment);
}

export async function createAssignment(
  user: AuthUser,
  values: AssignmentFormValues,
): Promise<TeacherAssignment> {
  const teacher = await requireTeacher(user);
  const course = await prisma.course.findFirst({
    where: { id: values.course_id, teacherId: teacher.id },
  });
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const metadata: AssignmentMetadata & { max_points?: number | null } = {
    instructions: values.instructions || null,
    similarity_threshold: values.similarity_threshold,
    accepted_formats: "pdf,jpg,jpeg,png,webp",
    teacher_id: teacher.id,
    max_points: values.max_points ? Number(values.max_points) : null,
  };

  const assignment = await prisma.assignment.create({
    data: {
      institutionId: teacher.institutionId,
      courseId: course.id,
      teacherId: teacher.id,
      title: values.title.trim(),
      description: values.description || "",
      dueAt: values.due_at ? new Date(values.due_at) : null,
      status: parseAssignmentStatus(values.status),
      metadata: metadata as Prisma.InputJsonValue,
    },
    include: { course: true, submissions: { include: { analysis: true } } },
  });

  return serializeTeacherAssignment(assignment);
}

export async function updateAssignment(
  user: AuthUser,
  assignmentId: string,
  values: Partial<AssignmentFormValues>,
): Promise<TeacherAssignment> {
  const teacher = await requireTeacher(user);
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, teacherId: teacher.id },
    include: { course: true, submissions: { include: { analysis: true } } },
  });
  if (!existing) {
    throw new NotFoundError("Assignment not found");
  }

  const meta = asMetadata(existing.metadata);
  const updatedMeta = {
    ...meta,
    instructions: values.instructions ?? meta.instructions ?? null,
    similarity_threshold:
      values.similarity_threshold ?? meta.similarity_threshold ?? 0.9,
    max_points:
      values.max_points !== undefined
        ? values.max_points
          ? Number(values.max_points)
          : null
        : ((meta as { max_points?: number | null }).max_points ?? null),
  };

  const assignment = await prisma.assignment.update({
    where: { id: existing.id },
    data: {
      title: values.title?.trim() ?? existing.title,
      description: values.description ?? existing.description,
      dueAt:
        values.due_at !== undefined
          ? values.due_at
            ? new Date(values.due_at)
            : null
          : existing.dueAt,
      status: values.status
        ? parseAssignmentStatus(values.status)
        : existing.status,
      metadata: updatedMeta as Prisma.InputJsonValue,
    },
    include: { course: true, submissions: { include: { analysis: true } } },
  });

  return serializeTeacherAssignment(assignment);
}

export async function deleteAssignment(
  user: AuthUser,
  assignmentId: string,
): Promise<void> {
  const teacher = await requireTeacher(user);
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, teacherId: teacher.id },
  });
  if (!assignment) {
    throw new NotFoundError("Assignment not found");
  }
  await prisma.assignment.delete({ where: { id: assignment.id } });
}

export async function getTeacherSubmissions(
  user: AuthUser,
  assignmentId: string,
) {
  const teacher = await requireTeacher(user);
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, teacherId: teacher.id },
    include: { course: true, submissions: { include: { analysis: true } } },
  });
  if (!assignment) {
    throw new NotFoundError("Assignment not found");
  }

  const submissions = await prisma.assignmentSubmission.findMany({
    where: { assignmentId },
    include: { analysis: true, assignment: { include: { course: true } } },
    orderBy: { submittedAt: "desc" },
  });

  return {
    assignment: serializeTeacherAssignment(assignment),
    submissions: submissions.map((submission) =>
      serializeSubmission(submission),
    ),
  };
}

export async function listStudentAssignments(
  user: AuthUser,
): Promise<StudentAssignment[]> {
  const student = await requireStudent(user);
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: student.id },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((item) => item.courseId);
  if (courseIds.length === 0) return [];

  const assignments = await prisma.assignment.findMany({
    where: {
      courseId: { in: courseIds },
      status: { in: ["PUBLISHED", "CLOSED"] },
    },
    include: { course: true, submissions: { include: { analysis: true } } },
    orderBy: { dueAt: "asc" },
  });

  const submissions = await prisma.assignmentSubmission.findMany({
    where: {
      studentId: student.id,
      assignmentId: { in: assignments.map((item) => item.id) },
    },
    include: { analysis: true, assignment: { include: { course: true } } },
  });
  const submissionByAssignment = new Map(
    submissions.map((submission) => [submission.assignmentId, submission]),
  );

  const teacherIds = [...new Set(assignments.map((item) => item.teacherId))];
  const teachers = await prisma.teacher.findMany({
    where: { id: { in: teacherIds } },
    include: { user: true },
  });
  const teacherNameById = new Map(
    teachers.map((teacher) => [
      teacher.id,
      teacher.user ? `${teacher.user.firstName} ${teacher.user.lastName}` : "",
    ]),
  );

  return assignments.map((assignment) =>
    serializeStudentAssignment(
      assignment,
      submissionByAssignment.get(assignment.id) ?? null,
      teacherNameById.get(assignment.teacherId) ?? "",
    ),
  );
}

export async function submitAssignment(
  user: AuthUser,
  assignmentId: string,
  files: File[],
  notes: string,
) {
  const student = await requireStudent(user);
  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      status: "PUBLISHED",
      course: { enrollments: { some: { studentId: student.id } } },
    },
    include: { course: true, submissions: { include: { analysis: true } } },
  });
  if (!assignment) {
    throw new NotFoundError("Assignment not found");
  }
  if (assignment.dueAt && assignment.dueAt < new Date()) {
    throw new ValidationError("Assignment deadline has passed");
  }
  if (files.length === 0) {
    throw new ValidationError("At least one file is required");
  }
  if (files.length > serverConfig.assignmentMaxFiles) {
    throw new ValidationError(
      `Maximum ${serverConfig.assignmentMaxFiles} files allowed`,
    );
  }

  const maxBytes = serverConfig.assignmentMaxFileMb * 1024 * 1024;
  for (const file of files) {
    if (file.size > maxBytes) {
      throw new ValidationError(`File ${file.name} exceeds size limit`);
    }
  }

  const existing = await prisma.assignmentSubmission.findUnique({
    where: {
      assignmentId_studentId: { assignmentId, studentId: student.id },
    },
    include: { analysis: true, assignment: { include: { course: true } } },
  });
  if (existing && !canResubmit(assignment)) {
    throw new ValidationError("Resubmission is not allowed after the deadline");
  }

  const storageDir = path.join(
    serverConfig.assignmentUploadDir,
    assignmentId,
    student.id,
  );
  await mkdir(storageDir, { recursive: true });

  const storedFiles: string[] = [];
  const originalFilenames: string[] = [];
  const hash = createHash("sha256");

  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    hash.update(buffer);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storedName = `${uuidv4()}-${safeName}`;
    const storedPath = path.join(storageDir, storedName);
    await writeFile(storedPath, buffer);
    storedFiles.push(storedPath);
    originalFilenames.push(file.name);
  }

  const contentHash = hash.digest("hex");
  const metadata = {
    student_name: `${student.user.firstName} ${student.user.lastName}`,
    roll_number: student.rollNumber,
    attempt_count: existing
      ? Number(asSubmissionMetadata(existing.metadata).attempt_count ?? 1) + 1
      : 1,
    original_filenames: originalFilenames,
    stored_files: storedFiles,
    storage_dir: storageDir,
    submission_notes: notes || null,
    page_count: 0,
    content_hash: contentHash,
  };

  const submission = existing
    ? await prisma.assignmentSubmission.update({
        where: { id: existing.id },
        data: {
          status: "SUBMITTED",
          fileName: originalFilenames[0] ?? null,
          filePath: storedFiles[0] ?? null,
          submittedAt: new Date(),
          metadata: metadata as Prisma.InputJsonValue,
        },
        include: { analysis: true, assignment: { include: { course: true } } },
      })
    : await prisma.assignmentSubmission.create({
        data: {
          assignmentId,
          studentId: student.id,
          status: "SUBMITTED",
          fileName: originalFilenames[0] ?? null,
          filePath: storedFiles[0] ?? null,
          submittedAt: new Date(),
          metadata: metadata as Prisma.InputJsonValue,
        },
        include: { analysis: true, assignment: { include: { course: true } } },
      });

  return { submission: serializeSubmission(submission, student) };
}
