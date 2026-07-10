import {
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import * as assignmentService from "@/server/assignments/assignment-service";
import type { AssignmentFormValues } from "@/types/assignments";

export const listTeacherAssignments: AuthenticatedHandler = (
  _request,
  context,
) =>
  handleRequest(async () => {
    const items = await assignmentService.listTeacherAssignments(context.user);
    return jsonResponse({ items });
  });

export const createAssignment: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<AssignmentFormValues>(request);
    const item = await assignmentService.createAssignment(context.user, body);
    return jsonResponse(item, 201);
  });

export const updateAssignment: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const body = await readJsonBody<AssignmentFormValues>(request);
    const item = await assignmentService.updateAssignment(
      context.user,
      params.assignmentId ?? "",
      body,
    );
    return jsonResponse(item);
  });

export const deleteAssignment: AuthenticatedHandler = (
  _request,
  context,
  params,
) =>
  handleRequest(async () => {
    await assignmentService.deleteAssignment(
      context.user,
      params.assignmentId ?? "",
    );
    return new Response(null, { status: 204 });
  });

export const getSubmissions: AuthenticatedHandler = (
  _request,
  context,
  params,
) =>
  handleRequest(async () => {
    const response = await assignmentService.getTeacherSubmissions(
      context.user,
      params.assignmentId ?? "",
    );
    return jsonResponse(response);
  });

export const listStudentAssignments: AuthenticatedHandler = (
  _request,
  context,
) =>
  handleRequest(async () => {
    const items = await assignmentService.listStudentAssignments(context.user);
    return jsonResponse({ items });
  });

export const submitAssignment: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);
    const notes = String(formData.get("notes") ?? "");

    const response = await assignmentService.submitAssignment(
      context.user,
      params.assignmentId ?? "",
      files,
      notes,
    );
    return jsonResponse(response);
  });
