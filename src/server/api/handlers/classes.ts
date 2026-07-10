import {
  getQueryParam,
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import * as classService from "@/server/classes/class-service";
import { ValidationError } from "@/server/errors";
import type { ClassFormValues, ScheduleSlot } from "@/types/class";

function parseOptionalInt(value: string | undefined): number | undefined {
  if (!value || value === "all") return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function enrollmentFilters(request: Request) {
  return {
    search: getQueryParam(request, "search"),
    department: (() => {
      const value = getQueryParam(request, "department");
      return value && value !== "all" ? value : undefined;
    })(),
    semester: parseOptionalInt(getQueryParam(request, "semester")),
    section: (() => {
      const value = getQueryParam(request, "section");
      return value && value !== "all" ? value : undefined;
    })(),
  };
}

export const listClasses: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const items = await classService.listClasses(context.user);
    return jsonResponse({ items });
  });

export const listSubjects: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const items = await classService.listSubjects(context.user);
    return jsonResponse({ items });
  });

export const createClass: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<ClassFormValues>(request);
    const item = await classService.createClass(context.user, body);
    return jsonResponse(item, 201);
  });

export const updateClass: AuthenticatedHandler = (request, context, params) =>
  handleRequest(async () => {
    const body = await readJsonBody<ClassFormValues>(request);
    const item = await classService.updateClass(
      context.user,
      params.classId ?? "",
      body,
    );
    return jsonResponse(item);
  });

export const deleteClass: AuthenticatedHandler = (_request, context, params) =>
  handleRequest(async () => {
    await classService.deleteClass(context.user, params.classId ?? "");
    return new Response(null, { status: 204 });
  });

export const assignStudentsPut: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ studentIds: string[] }>(request);
    const item = await classService.assignStudents(
      context.user,
      params.classId ?? "",
      body.studentIds,
    );
    return jsonResponse(item);
  });

export const assignSubjects: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ subjectIds: string[] }>(request);
    const item = await classService.assignSubjects(
      context.user,
      params.classId ?? "",
      body.subjectIds,
    );
    return jsonResponse(item);
  });

export const assignSchedule: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ schedule: ScheduleSlot[] }>(request);
    const item = await classService.assignSchedule(
      context.user,
      params.classId ?? "",
      body.schedule,
    );
    return jsonResponse(item);
  });

export const assignClassroom: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ classroomId: string | null }>(request);
    const item = await classService.assignClassroom(
      context.user,
      params.classId ?? "",
      body.classroomId,
    );
    return jsonResponse(item);
  });

export const listClassStudents: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const items = await classService.listClassStudents(
      context.user,
      params.classId ?? "",
      enrollmentFilters(request),
    );
    return jsonResponse({ items });
  });

export const addClassStudents: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ studentIds: string[] }>(request);
    const items = await classService.addStudents(
      context.user,
      params.classId ?? "",
      body.studentIds,
    );
    return jsonResponse({ items });
  });

export const removeClassStudent: AuthenticatedHandler = (
  _request,
  context,
  params,
) =>
  handleRequest(async () => {
    await classService.removeStudent(
      context.user,
      params.classId ?? "",
      params.studentId ?? "",
    );
    return new Response(null, { status: 204 });
  });

export const listStudents: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const items = await classService.listStudents(
      context.user,
      enrollmentFilters(request),
    );
    return jsonResponse({ items });
  });

export const listUnassignedStudents: AuthenticatedHandler = (
  request,
  context,
) =>
  handleRequest(async () => {
    const classId = getQueryParam(request, "classId");
    if (!classId) {
      throw new ValidationError("classId is required");
    }
    const items = await classService.listUnassignedStudents(
      context.user,
      classId,
      enrollmentFilters(request),
    );
    return jsonResponse({ items });
  });
