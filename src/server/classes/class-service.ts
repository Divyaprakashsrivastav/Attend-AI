import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import type {
  ClassFormValues,
  ClassItem,
  ScheduleSlot,
  Subject,
} from "@/types/class";
import type { EnrollmentStudent } from "@/types/class-enrollment";

type CourseWithEnrollments = Prisma.CourseGetPayload<{
  include: { enrollments: true; subject: true };
}>;

type StudentWithUser = Prisma.StudentGetPayload<{
  include: { user: true; registeredDevices: true };
}>;

type EnrollmentWithStudent = Prisma.EnrollmentGetPayload<{
  include: {
    student: { include: { user: true; registeredDevices: true } };
  };
}>;

export interface StudentListFilters {
  search?: string;
  department?: string;
  semester?: number;
  section?: string;
}

function scheduleData(course: { schedule: unknown }): Record<string, unknown> {
  if (
    course.schedule &&
    typeof course.schedule === "object" &&
    !Array.isArray(course.schedule)
  ) {
    return course.schedule as Record<string, unknown>;
  }
  return {};
}

function scheduleSlots(course: { schedule: unknown }): ScheduleSlot[] {
  const data = scheduleData(course);
  const rawSlots = data.slots;
  if (!Array.isArray(rawSlots)) return [];

  return rawSlots
    .filter(
      (slot): slot is Record<string, unknown> =>
        typeof slot === "object" && slot !== null,
    )
    .map((slot) => ({
      id: String(slot.id ?? ""),
      day: String(slot.day ?? "monday") as ScheduleSlot["day"],
      startTime: String(slot.startTime ?? slot.start_time ?? "09:00"),
      endTime: String(slot.endTime ?? slot.end_time ?? "10:00"),
      subjectId: String(slot.subjectId ?? slot.subject_id ?? ""),
    }));
}

function subjectIds(course: CourseWithEnrollments): string[] {
  const data = scheduleData(course);
  const raw = data.subject_ids;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map(String);
  }
  return [course.subjectId];
}

export function courseToResponse(course: CourseWithEnrollments): ClassItem {
  return {
    id: course.id,
    name: course.name,
    code: course.code,
    description: course.description ?? "",
    department: course.department ?? "",
    semester: course.semester,
    section: course.section,
    academicYear: course.academicYear,
    studentIds: course.enrollments.map((enrollment) => enrollment.studentId),
    subjectIds: subjectIds(course),
    classroomId: course.classroomId,
    schedule: scheduleSlots(course),
    status: (course.status ?? "active") as ClassItem["status"],
    color: course.color ?? "violet",
  };
}

function subjectToResponse(subject: {
  id: string;
  code: string;
  name: string;
}): Subject {
  return {
    id: subject.id,
    code: subject.code,
    name: subject.name,
    credits: 0,
  };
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

function validateStatus(status: string) {
  if (status !== "active" && status !== "archived") {
    throw new ValidationError("Status must be active or archived");
  }
}

function parseUuids(values: string[], label: string): string[] {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  for (const value of values) {
    if (!uuidPattern.test(value)) {
      throw new ValidationError(`Invalid ${label} id`);
    }
  }
  return values;
}

function serializeStudent(
  student: StudentWithUser,
  joinedAt?: Date | null,
): EnrollmentStudent {
  const user = student.user;
  return {
    id: student.id,
    userId: student.userId,
    name: user ? `${user.firstName} ${user.lastName}` : student.rollNumber,
    email: user?.email ?? "",
    avatarUrl: user?.avatarUrl ?? null,
    rollNumber: student.rollNumber,
    department: student.department,
    semester: student.semester,
    section: student.section,
    faceRegistered: student.faceRegistered,
    deviceRegistered: student.registeredDevices.some(
      (device) => device.isActive,
    ),
    joinedAt: joinedAt?.toISOString() ?? null,
  };
}

function serializeEnrollment(
  enrollment: EnrollmentWithStudent,
): EnrollmentStudent {
  return serializeStudent(enrollment.student, enrollment.createdAt);
}

function buildStudentWhere(
  institutionId: string,
  filters: StudentListFilters,
): Prisma.StudentWhereInput {
  const where: Prisma.StudentWhereInput = { institutionId };

  if (filters.department) {
    where.department = filters.department;
  }
  if (filters.semester !== undefined) {
    where.semester = filters.semester;
  }
  if (filters.section) {
    where.section = filters.section;
  }
  if (filters.search?.trim()) {
    const query = filters.search.trim();
    where.OR = [
      { rollNumber: { contains: query, mode: "insensitive" } },
      { user: { firstName: { contains: query, mode: "insensitive" } } },
      { user: { lastName: { contains: query, mode: "insensitive" } } },
      { user: { email: { contains: query, mode: "insensitive" } } },
    ];
  }

  return where;
}

async function getCourseForTeacher(courseId: string, teacherId: string) {
  return prisma.course.findFirst({
    where: { id: courseId, teacherId },
    include: { enrollments: true, subject: true },
  });
}

export async function listClasses(user: AuthUser): Promise<ClassItem[]> {
  const teacher = await requireTeacher(user);
  const courses = await prisma.course.findMany({
    where: { teacherId: teacher.id },
    include: { enrollments: true, subject: true },
    orderBy: { name: "asc" },
  });
  return courses.map(courseToResponse);
}

export async function listSubjects(user: AuthUser): Promise<Subject[]> {
  const teacher = await requireTeacher(user);
  const subjects = await prisma.subject.findMany({
    where: { institutionId: teacher.institutionId },
    orderBy: { name: "asc" },
  });
  return subjects.map(subjectToResponse);
}

export async function createClass(
  user: AuthUser,
  payload: ClassFormValues,
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  validateStatus(payload.status);

  const code = payload.code.trim();
  const section = payload.section.trim() || "A";

  const duplicate = await prisma.course.findFirst({
    where: {
      institutionId: teacher.institutionId,
      code,
      section,
    },
  });
  if (duplicate) {
    throw new ConflictError(
      "A class with this code and section already exists",
    );
  }

  let subject = await prisma.subject.findFirst({
    where: { institutionId: teacher.institutionId, code },
  });
  if (!subject) {
    subject = await prisma.subject.create({
      data: {
        institutionId: teacher.institutionId,
        code,
        name: payload.name.trim(),
      },
    });
  }

  const course = await prisma.course.create({
    data: {
      institutionId: teacher.institutionId,
      subjectId: subject.id,
      teacherId: teacher.id,
      code,
      name: payload.name.trim(),
      section,
      semester: payload.semester,
      academicYear: payload.academicYear.trim() || "2025-26",
      description: payload.description.trim(),
      department: payload.department.trim(),
      status: payload.status.trim() || "active",
      color: payload.color.trim() || "violet",
      schedule: { slots: [], subject_ids: [subject.id] },
    },
    include: { enrollments: true, subject: true },
  });

  return courseToResponse(course);
}

export async function updateClass(
  user: AuthUser,
  courseId: string,
  payload: ClassFormValues,
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  validateStatus(payload.status);

  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const code = payload.code.trim();
  const section = payload.section.trim() || "A";

  const duplicate = await prisma.course.findFirst({
    where: {
      institutionId: teacher.institutionId,
      code,
      section,
      NOT: { id: course.id },
    },
  });
  if (duplicate) {
    throw new ConflictError(
      "A class with this code and section already exists",
    );
  }

  const updated = await prisma.course.update({
    where: { id: course.id },
    data: {
      name: payload.name.trim(),
      code,
      section,
      semester: payload.semester,
      academicYear: payload.academicYear.trim() || "2025-26",
      description: payload.description.trim(),
      department: payload.department.trim(),
      status: payload.status.trim() || "active",
      color: payload.color.trim() || "violet",
    },
    include: { enrollments: true, subject: true },
  });

  return courseToResponse(updated);
}

export async function deleteClass(
  user: AuthUser,
  courseId: string,
): Promise<void> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }
  await prisma.course.delete({ where: { id: course.id } });
}

export async function assignStudents(
  user: AuthUser,
  courseId: string,
  studentIds: string[],
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const parsedIds = parseUuids(studentIds, "student");
  const students = await prisma.student.findMany({
    where: { institutionId: teacher.institutionId, id: { in: parsedIds } },
  });
  if (students.length !== parsedIds.length) {
    throw new ValidationError("One or more students were not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.enrollment.deleteMany({ where: { courseId: course.id } });
    if (parsedIds.length > 0) {
      await tx.enrollment.createMany({
        data: parsedIds.map((studentId) => ({
          institutionId: teacher.institutionId,
          courseId: course.id,
          studentId,
        })),
        skipDuplicates: true,
      });
    }
  });

  const refreshed = await getCourseForTeacher(courseId, teacher.id);
  if (!refreshed) {
    throw new NotFoundError("Class not found");
  }
  return courseToResponse(refreshed);
}

export async function assignSubjects(
  user: AuthUser,
  courseId: string,
  subjectIdsInput: string[],
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }
  if (subjectIdsInput.length === 0) {
    throw new ValidationError("At least one subject is required");
  }

  const parsedIds = parseUuids(subjectIdsInput, "subject");
  for (const subjectId of parsedIds) {
    const subject = await prisma.subject.findFirst({
      where: { id: subjectId, institutionId: teacher.institutionId },
    });
    if (!subject) {
      throw new ValidationError("One or more subjects were not found");
    }
  }

  const schedule = scheduleData(course);
  schedule.subject_ids = parsedIds;

  const updated = await prisma.course.update({
    where: { id: course.id },
    data: {
      subjectId: parsedIds[0],
      schedule: schedule as Prisma.InputJsonValue,
    },
    include: { enrollments: true, subject: true },
  });

  return courseToResponse(updated);
}

export async function assignSchedule(
  user: AuthUser,
  courseId: string,
  schedule: ScheduleSlot[],
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const scheduleJson = scheduleData(course);
  scheduleJson.slots = schedule;
  if (!scheduleJson.subject_ids) {
    scheduleJson.subject_ids = [course.subjectId];
  }

  const updated = await prisma.course.update({
    where: { id: course.id },
    data: { schedule: scheduleJson as Prisma.InputJsonValue },
    include: { enrollments: true, subject: true },
  });

  return courseToResponse(updated);
}

export async function assignClassroom(
  user: AuthUser,
  courseId: string,
  classroomId: string | null,
): Promise<ClassItem> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const updated = await prisma.course.update({
    where: { id: course.id },
    data: { classroomId: classroomId?.trim() || null },
    include: { enrollments: true, subject: true },
  });

  return courseToResponse(updated);
}

export async function listClassStudents(
  user: AuthUser,
  courseId: string,
  filters: StudentListFilters = {},
): Promise<EnrollmentStudent[]> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const studentWhere = buildStudentWhere(teacher.institutionId, filters);
  const enrollments = await prisma.enrollment.findMany({
    where: {
      courseId: course.id,
      student: studentWhere,
    },
    include: {
      student: { include: { user: true, registeredDevices: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return enrollments.map(serializeEnrollment);
}

export async function listUnassignedStudents(
  user: AuthUser,
  courseId: string,
  filters: StudentListFilters = {},
): Promise<EnrollmentStudent[]> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const enrolledIds = course.enrollments.map(
    (enrollment) => enrollment.studentId,
  );
  const where = buildStudentWhere(teacher.institutionId, filters);
  if (enrolledIds.length > 0) {
    where.id = { notIn: enrolledIds };
  }

  const students = await prisma.student.findMany({
    where,
    include: { user: true, registeredDevices: true },
    orderBy: { rollNumber: "asc" },
  });

  return students.map((student) => serializeStudent(student));
}

export async function listStudents(
  user: AuthUser,
  filters: StudentListFilters = {},
): Promise<EnrollmentStudent[]> {
  const teacher = await requireTeacher(user);
  const students = await prisma.student.findMany({
    where: buildStudentWhere(teacher.institutionId, filters),
    include: { user: true, registeredDevices: true },
    orderBy: { rollNumber: "asc" },
  });
  return students.map((student) => serializeStudent(student));
}

export async function addStudents(
  user: AuthUser,
  courseId: string,
  studentIds: string[],
): Promise<EnrollmentStudent[]> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const parsedIds = parseUuids(studentIds, "student");
  const students = await prisma.student.findMany({
    where: { institutionId: teacher.institutionId, id: { in: parsedIds } },
  });
  if (students.length !== parsedIds.length) {
    throw new ValidationError("One or more students were not found");
  }

  await prisma.enrollment.createMany({
    data: parsedIds.map((studentId) => ({
      institutionId: teacher.institutionId,
      courseId: course.id,
      studentId,
    })),
    skipDuplicates: true,
  });

  return listClassStudents(user, courseId);
}

export async function removeStudent(
  user: AuthUser,
  courseId: string,
  studentId: string,
): Promise<void> {
  const teacher = await requireTeacher(user);
  const course = await getCourseForTeacher(courseId, teacher.id);
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const result = await prisma.enrollment.deleteMany({
    where: { courseId: course.id, studentId },
  });
  if (result.count === 0) {
    throw new NotFoundError("Enrollment not found");
  }
}
