import {
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import * as studentService from "@/server/student/student-service";
import type {
  DeviceRegisterPayload,
  StudentFaceRegisterPayload,
  StudentProfileUpdate,
} from "@/types/student-profile";

export const getProfile: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const profile = await studentService.getProfile(context.user);
    return jsonResponse(profile);
  });

export const updateProfile: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<StudentProfileUpdate>(request);
    const profile = await studentService.updateProfile(context.user, body);
    return jsonResponse(profile);
  });

export const registerDevice: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<DeviceRegisterPayload>(request);
    const profile = await studentService.registerDevice(context.user, {
      ...body,
      user_agent: body.user_agent ?? context.userAgent ?? null,
    });
    return jsonResponse(profile);
  });

export const completeOnboarding: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const profile = await studentService.completeOnboarding(context.user);
    return jsonResponse({
      message: "Onboarding completed successfully",
      profile,
    });
  });

export const getFaceStatus: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const status = await studentService.getFaceStatus(context.user);
    return jsonResponse(status);
  });

export const registerFace: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<StudentFaceRegisterPayload>(request);
    const status = await studentService.registerFace(context.user, body);
    return jsonResponse({
      message: "Face registered successfully",
      status,
    });
  });
