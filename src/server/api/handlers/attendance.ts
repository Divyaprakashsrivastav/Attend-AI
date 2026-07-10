import * as attendanceService from "@/server/attendance/attendance-service";
import { serializeSession } from "@/server/attendance/serializers";
import {
  getQueryParam,
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
  type PublicHandler,
} from "@/server/api/handle-request";
import { ApiError } from "@/server/errors";
import {
  markAttendance,
  verifyFace,
} from "@/server/face/face-attendance-service";
import type {
  AttendanceMarkPayload,
  FaceVerificationPayload,
  JoinAttendancePayload,
  StartSessionPayload,
} from "@/types/attendance-session-live";

function goneResponse(error: ApiError): Response {
  return Response.json(
    { detail: error.message, code: error.code },
    { status: 410 },
  );
}

export const getCatalog: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const catalog = await attendanceService.getCatalog(context.user);
    return jsonResponse(catalog);
  });

export const getActive: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const detail = await attendanceService.getActiveSessionDetail(context.user);
    return jsonResponse(detail);
  });

export const getStudentActive: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const session = await attendanceService.getStudentActive(context.user);
    return jsonResponse(session);
  });

export const getHistory: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const search = getQueryParam(request, "search");
    const status = getQueryParam(request, "status");
    const history = await attendanceService.listHistory(context.user, {
      search,
      status,
    });
    return jsonResponse(history);
  });

export const startSession: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<StartSessionPayload>(request);
    const detail = await attendanceService.startSession(context.user, {
      courseId: body.course_id,
      subjectId: body.subject_id,
      durationMinutes: body.duration_minutes,
      verificationMethod: body.verification_method,
    });
    return jsonResponse(detail);
  });

export const endSession: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ session_id: string }>(request);
    const detail = await attendanceService.endSession(
      context.user,
      body.session_id,
    );
    return jsonResponse(detail);
  });

export const pauseSession: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ session_id: string }>(request);
    const detail = await attendanceService.pauseSession(
      context.user,
      body.session_id,
    );
    return jsonResponse(detail);
  });

export const resumeSession: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ session_id: string }>(request);
    const detail = await attendanceService.resumeSession(
      context.user,
      body.session_id,
    );
    return jsonResponse(detail);
  });

export const getSessionByCode: PublicHandler = (request, _context, params) =>
  handleRequest(async () => {
    try {
      const session = await attendanceService.getScannableSession(
        params.code ?? "",
      );
      return jsonResponse({
        session: serializeSession(session, undefined, { includeJoinUrl: true }),
      });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 400) {
        return goneResponse(error);
      }
      throw error;
    }
  });

export const getSessionDetail: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const sessionId = params.id;
    if (!sessionId) {
      throw new ApiError("Session id is required", 400);
    }
    const detail = await attendanceService.getSessionDetail(
      context.user,
      sessionId,
    );
    return jsonResponse(detail);
  });

export const getLive: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const live = await attendanceService.getLiveView(context.user);
    return jsonResponse(live);
  });

export const joinAttendance: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<JoinAttendancePayload>(request);
    const detail = await attendanceService.studentJoin(context.user, {
      sessionId: body.session_id,
      deviceFingerprint: body.device_fingerprint,
      browser: body.browser,
      operatingSystem: body.operating_system,
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
      gpsLatitude: body.gps_latitude,
      gpsLongitude: body.gps_longitude,
    });
    return jsonResponse(detail);
  });

export const verifyAttendance: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<
      JoinAttendancePayload & { attendance_id: string }
    >(request);
    const item = await attendanceService.verifyAttendance(
      context.user,
      body.attendance_id,
      {
        deviceFingerprint: body.device_fingerprint,
        browser: body.browser,
        operatingSystem: body.operating_system,
        userAgent: context.userAgent,
        ipAddress: context.ipAddress,
        gpsLatitude: body.gps_latitude,
        gpsLongitude: body.gps_longitude,
      },
    );
    return jsonResponse(item);
  });

export const getRisk: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "session_id");
    const attendanceId = getQueryParam(request, "attendance_id");
    const summary = await attendanceService.getRisk(context.user, {
      sessionId,
      attendanceId,
    });
    return jsonResponse(summary);
  });

export const getStatus: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "session_id");
    if (!sessionId) {
      throw new ApiError("session_id is required", 400);
    }
    const status = await attendanceService.getStudentStatus(
      context.user,
      sessionId,
    );
    return jsonResponse(status);
  });

export const verifyFaceHandler: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<FaceVerificationPayload>(request);
    const result = await verifyFace(context.user, body);
    return jsonResponse(result);
  });

export const markAttendanceHandler: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<AttendanceMarkPayload>(request);
    const receipt = await markAttendance(context.user, body, {
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
    });
    return jsonResponse(receipt);
  });

export const getSessionDetailForViewer: AuthenticatedHandler = (
  request,
  context,
  params,
) =>
  handleRequest(async () => {
    const sessionId = params.id;
    if (!sessionId) {
      throw new ApiError("Session id is required", 400);
    }
    const detail = await attendanceService.getSessionForViewer(
      context.user,
      sessionId,
    );
    return jsonResponse(detail);
  });

export const joinSessionDetail: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<JoinAttendancePayload>(request);
    const detail = await attendanceService.studentJoin(context.user, {
      sessionId: body.session_id,
      deviceFingerprint: body.device_fingerprint,
      browser: body.browser,
      operatingSystem: body.operating_system,
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
      gpsLatitude: body.gps_latitude,
      gpsLongitude: body.gps_longitude,
    });
    return jsonResponse(detail);
  });
