import { requireUser } from "@/server/auth/require-user";
import * as attendanceHandlers from "@/server/api/handlers/attendance";
import * as attendanceReportingHandlers from "@/server/api/handlers/attendance-reporting";
import * as assignmentHandlers from "@/server/api/handlers/assignments";
import * as bluetoothHandlers from "@/server/api/handlers/bluetooth";
import * as classHandlers from "@/server/api/handlers/classes";
import * as notificationHandlers from "@/server/api/handlers/notifications";
import * as studentHandlers from "@/server/api/handlers/student";
import { authService } from "@/server/auth/auth-service";
import { userToResponse } from "@/server/auth/types";
import { serverConfig } from "@/server/config";
import { ApiError, errorResponse, NotFoundError } from "@/server/errors";
import { prisma } from "@/lib/prisma";

export interface HandlerContext {
  user: import("@/server/auth/types").AuthUser;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface PublicHandlerContext {
  user?: import("@/server/auth/types").AuthUser | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export type RouteParams = Record<string, string>;

export type AuthenticatedHandler = (
  request: Request,
  context: HandlerContext,
  params: RouteParams,
) => Promise<Response>;

export type PublicHandler = (
  request: Request,
  context: PublicHandlerContext,
  params: RouteParams,
) => Promise<Response>;

type RouteDefinition =
  | {
      method: string;
      pattern: RegExp;
      public?: boolean;
      handler: (
        request: Request,
        context: HandlerContext,
        params: RouteParams,
      ) => Promise<Response>;
    }
  | {
      method: string;
      pattern: RegExp;
      public: true;
      handler: (
        request: Request,
        context: PublicHandlerContext,
        params: RouteParams,
      ) => Promise<Response>;
    };

function getRequestMeta(request: Request): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded?.split(",")[0]?.trim() ?? null;
  const userAgent = request.headers.get("user-agent");
  return { ipAddress, userAgent };
}

export async function readJsonBody<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

export function jsonResponse<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}

export async function handleRequest(
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    return errorResponse(error);
  }
}

export function getQueryParam(
  request: Request,
  key: string,
): string | undefined {
  const value = new URL(request.url).searchParams.get(key);
  return value ?? undefined;
}

function matchRoute(
  method: string,
  pathSegments: string[],
): { route: RouteDefinition; params: RouteParams } | null {
  const path = pathSegments.join("/");

  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;

    const params: RouteParams = {};
    if (route.paramKeys) {
      route.paramKeys.forEach((key, index) => {
        const value = match[index + 1];
        if (value !== undefined) {
          params[key] = value;
        }
      });
    }

    return { route, params };
  }

  return null;
}

type RoutedHandler = RouteDefinition & {
  paramKeys?: string[];
};

const ROUTES: RoutedHandler[] = [
  {
    method: "GET",
    pattern: /^attendance\/session\/catalog$/,
    handler: attendanceHandlers.getCatalog,
  },
  {
    method: "GET",
    pattern: /^attendance\/session\/active$/,
    handler: attendanceHandlers.getActive,
  },
  {
    method: "GET",
    pattern: /^attendance\/session\/student-active$/,
    handler: attendanceHandlers.getStudentActive,
  },
  {
    method: "GET",
    pattern: /^attendance\/session\/history$/,
    handler: attendanceHandlers.getHistory,
  },
  {
    method: "POST",
    pattern: /^attendance\/session\/start$/,
    handler: attendanceHandlers.startSession,
  },
  {
    method: "POST",
    pattern: /^attendance\/session\/end$/,
    handler: attendanceHandlers.endSession,
  },
  {
    method: "POST",
    pattern: /^attendance\/session\/pause$/,
    handler: attendanceHandlers.pauseSession,
  },
  {
    method: "POST",
    pattern: /^attendance\/session\/resume$/,
    handler: attendanceHandlers.resumeSession,
  },
  {
    method: "GET",
    pattern: /^attendance\/session\/detail\/([^/]+)$/,
    paramKeys: ["id"],
    handler: attendanceHandlers.getSessionDetail,
  },
  {
    method: "GET",
    pattern: /^attendance\/session\/([^/]+)$/,
    paramKeys: ["code"],
    public: true,
    handler: attendanceHandlers.getSessionByCode,
  },
  {
    method: "GET",
    pattern: /^attendance\/live$/,
    handler: attendanceHandlers.getLive,
  },
  {
    method: "POST",
    pattern: /^attendance\/join$/,
    handler: attendanceHandlers.joinAttendance,
  },
  {
    method: "GET",
    pattern: /^attendance\/status$/,
    handler: attendanceHandlers.getStatus,
  },
  {
    method: "POST",
    pattern: /^attendance\/verify$/,
    handler: attendanceHandlers.verifyAttendance,
  },
  {
    method: "GET",
    pattern: /^attendance\/risk$/,
    handler: attendanceHandlers.getRisk,
  },
  {
    method: "POST",
    pattern: /^attendance\/verify-face$/,
    handler: attendanceHandlers.verifyFaceHandler,
  },
  {
    method: "POST",
    pattern: /^attendance\/mark$/,
    handler: attendanceHandlers.markAttendanceHandler,
  },
  {
    method: "GET",
    pattern: /^attendance\/history$/,
    handler: attendanceReportingHandlers.getAttendanceHistory,
  },
  {
    method: "GET",
    pattern: /^attendance\/report\/([^/]+)$/,
    paramKeys: ["sessionId"],
    handler: attendanceReportingHandlers.getAttendanceReport,
  },
  {
    method: "GET",
    pattern: /^attendance\/student$/,
    handler: attendanceReportingHandlers.getStudentAttendance,
  },
  {
    method: "GET",
    pattern: /^attendance\/analytics$/,
    handler: attendanceReportingHandlers.getAttendanceAnalytics,
  },
  {
    method: "GET",
    pattern: /^attendance\/export\/pdf$/,
    handler: attendanceReportingHandlers.exportAttendancePdf,
  },
  {
    method: "GET",
    pattern: /^attendance\/export\/excel$/,
    handler: attendanceReportingHandlers.exportAttendanceExcel,
  },
  {
    method: "GET",
    pattern: /^attendance\/bluetooth\/teacher$/,
    handler: bluetoothHandlers.getTeacherStatus,
  },
  {
    method: "POST",
    pattern: /^attendance\/bluetooth\/start$/,
    handler: bluetoothHandlers.startBluetooth,
  },
  {
    method: "POST",
    pattern: /^attendance\/bluetooth\/stop$/,
    handler: bluetoothHandlers.stopBluetooth,
  },
  {
    method: "GET",
    pattern: /^attendance\/bluetooth\/student$/,
    handler: bluetoothHandlers.getStudentStatus,
  },
  {
    method: "GET",
    pattern: /^attendance\/bluetooth\/status$/,
    handler: bluetoothHandlers.getVerificationStatus,
  },
  {
    method: "POST",
    pattern: /^attendance\/bluetooth\/detect$/,
    handler: bluetoothHandlers.reportDetection,
  },
  {
    method: "POST",
    pattern: /^attendance\/bluetooth\/verify$/,
    handler: bluetoothHandlers.verifyBluetooth,
  },
  {
    method: "GET",
    pattern: /^classes$/,
    handler: classHandlers.listClasses,
  },
  {
    method: "GET",
    pattern: /^classes\/subjects$/,
    handler: classHandlers.listSubjects,
  },
  {
    method: "POST",
    pattern: /^classes$/,
    handler: classHandlers.createClass,
  },
  {
    method: "PUT",
    pattern: /^classes\/([^/]+)$/,
    paramKeys: ["classId"],
    handler: classHandlers.updateClass,
  },
  {
    method: "DELETE",
    pattern: /^classes\/([^/]+)$/,
    paramKeys: ["classId"],
    handler: classHandlers.deleteClass,
  },
  {
    method: "GET",
    pattern: /^classes\/([^/]+)\/students$/,
    paramKeys: ["classId"],
    handler: classHandlers.listClassStudents,
  },
  {
    method: "POST",
    pattern: /^classes\/([^/]+)\/students$/,
    paramKeys: ["classId"],
    handler: classHandlers.addClassStudents,
  },
  {
    method: "PUT",
    pattern: /^classes\/([^/]+)\/students$/,
    paramKeys: ["classId"],
    handler: classHandlers.assignStudentsPut,
  },
  {
    method: "DELETE",
    pattern: /^classes\/([^/]+)\/students\/([^/]+)$/,
    paramKeys: ["classId", "studentId"],
    handler: classHandlers.removeClassStudent,
  },
  {
    method: "PUT",
    pattern: /^classes\/([^/]+)\/subjects$/,
    paramKeys: ["classId"],
    handler: classHandlers.assignSubjects,
  },
  {
    method: "PUT",
    pattern: /^classes\/([^/]+)\/schedule$/,
    paramKeys: ["classId"],
    handler: classHandlers.assignSchedule,
  },
  {
    method: "PUT",
    pattern: /^classes\/([^/]+)\/classroom$/,
    paramKeys: ["classId"],
    handler: classHandlers.assignClassroom,
  },
  {
    method: "GET",
    pattern: /^students$/,
    handler: classHandlers.listStudents,
  },
  {
    method: "GET",
    pattern: /^students\/unassigned$/,
    handler: classHandlers.listUnassignedStudents,
  },
  {
    method: "GET",
    pattern: /^notifications$/,
    handler: notificationHandlers.listNotifications,
  },
  {
    method: "POST",
    pattern: /^notifications\/send$/,
    handler: notificationHandlers.sendNotification,
  },
  {
    method: "PATCH",
    pattern: /^notifications\/read$/,
    handler: notificationHandlers.markNotificationsRead,
  },
  {
    method: "DELETE",
    pattern: /^notifications\/([^/]+)$/,
    paramKeys: ["notificationId"],
    handler: notificationHandlers.deleteNotification,
  },
  {
    method: "GET",
    pattern: /^assignments$/,
    handler: assignmentHandlers.listTeacherAssignments,
  },
  {
    method: "POST",
    pattern: /^assignments$/,
    handler: assignmentHandlers.createAssignment,
  },
  {
    method: "PUT",
    pattern: /^assignments\/([^/]+)$/,
    paramKeys: ["assignmentId"],
    handler: assignmentHandlers.updateAssignment,
  },
  {
    method: "DELETE",
    pattern: /^assignments\/([^/]+)$/,
    paramKeys: ["assignmentId"],
    handler: assignmentHandlers.deleteAssignment,
  },
  {
    method: "GET",
    pattern: /^assignments\/([^/]+)\/submissions$/,
    paramKeys: ["assignmentId"],
    handler: assignmentHandlers.getSubmissions,
  },
  {
    method: "GET",
    pattern: /^assignments\/student$/,
    handler: assignmentHandlers.listStudentAssignments,
  },
  {
    method: "POST",
    pattern: /^assignments\/([^/]+)\/submit$/,
    paramKeys: ["assignmentId"],
    handler: assignmentHandlers.submitAssignment,
  },
  {
    method: "GET",
    pattern: /^student\/profile$/,
    handler: studentHandlers.getProfile,
  },
  {
    method: "PUT",
    pattern: /^student\/profile$/,
    handler: studentHandlers.updateProfile,
  },
  {
    method: "GET",
    pattern: /^student\/face\/status$/,
    handler: studentHandlers.getFaceStatus,
  },
  {
    method: "POST",
    pattern: /^student\/face\/register$/,
    handler: studentHandlers.registerFace,
  },
  {
    method: "POST",
    pattern: /^student\/device\/register$/,
    handler: studentHandlers.registerDevice,
  },
  {
    method: "POST",
    pattern: /^student\/onboarding\/complete$/,
    handler: studentHandlers.completeOnboarding,
  },
];

async function checkDbConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

async function handlePublicRoute(
  request: Request,
  pathSegments: string[],
): Promise<Response | null> {
  const path = pathSegments.join("/");

  if (request.method === "GET" && path === "health") {
    return jsonResponse({
      service: serverConfig.appName,
      version: serverConfig.appVersion,
      environment: serverConfig.environment,
    });
  }

  if (request.method === "GET" && path === "ready") {
    const ready = await checkDbConnection();
    if (!ready) {
      return Response.json(
        {
          error: {
            code: "database_unavailable",
            message: "Database is not reachable",
          },
        },
        { status: 503 },
      );
    }
    return jsonResponse({ message: "ready" });
  }

  return null;
}

async function handleAuthRoute(
  request: Request,
  pathSegments: string[],
): Promise<Response | null> {
  const path = pathSegments.join("/");
  const meta = getRequestMeta(request);

  if (request.method === "POST" && path === "auth/login") {
    return handleRequest(async () => {
      const body = await readJsonBody<{ email: string; password: string }>(
        request,
      );
      const [user, accessToken, refreshToken] = await authService.login({
        email: body.email,
        password: body.password,
        user_agent: meta.userAgent,
        ip_address: meta.ipAddress,
      });
      return jsonResponse({
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: "bearer",
        user: userToResponse(user),
      });
    });
  }

  if (request.method === "POST" && path === "auth/register") {
    return handleRequest(async () => {
      const body = await readJsonBody<{
        email: string;
        password: string;
        first_name: string;
        last_name: string;
        role: "student" | "teacher" | "admin";
        institution_name: string;
        roll_number?: string | null;
        employee_id?: string | null;
        department?: string | null;
        semester?: number | null;
        section?: string | null;
      }>(request);
      const [user, accessToken, refreshToken] = await authService.register({
        ...body,
        user_agent: meta.userAgent,
        ip_address: meta.ipAddress,
      });
      return jsonResponse(
        {
          access_token: accessToken,
          refresh_token: refreshToken,
          token_type: "bearer",
          user: userToResponse(user),
        },
        201,
      );
    });
  }

  if (request.method === "POST" && path === "auth/forgot-password") {
    return handleRequest(async () => {
      const body = await readJsonBody<{ email: string }>(request);
      const resetUrl = await authService.forgotPassword(body.email);
      return jsonResponse({
        message:
          "If an account exists for that email, a reset link has been sent.",
        reset_url: resetUrl,
      });
    });
  }

  if (request.method === "POST" && path === "auth/reset-password") {
    return handleRequest(async () => {
      const body = await readJsonBody<{ token: string; password: string }>(
        request,
      );
      await authService.resetPassword(body.token, body.password);
      return jsonResponse({ message: "Password reset successfully" });
    });
  }

  if (request.method === "POST" && path === "auth/refresh") {
    return handleRequest(async () => {
      const body = await readJsonBody<{ refresh_token: string }>(request);
      const [user, accessToken, refreshToken] = await authService.refresh({
        refresh_token: body.refresh_token,
        user_agent: meta.userAgent,
        ip_address: meta.ipAddress,
      });
      return jsonResponse({
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: "bearer",
        user: userToResponse(user),
      });
    });
  }

  if (request.method === "POST" && path === "auth/logout") {
    return handleRequest(async () => {
      const body = await readJsonBody<{ refresh_token: string }>(request);
      await authService.logout(body.refresh_token);
      return jsonResponse({ message: "Logged out" });
    });
  }

  if (request.method === "GET" && path === "auth/me") {
    return handleRequest(async () => {
      const user = await requireUser(request);
      return jsonResponse(userToResponse(user));
    });
  }

  return null;
}

export async function handleApiRequest(
  request: Request,
  pathParams: { path: string[] },
): Promise<Response> {
  try {
    const pathSegments = pathParams.path ?? [];
    const meta = getRequestMeta(request);

    const publicResponse = await handlePublicRoute(request, pathSegments);
    if (publicResponse) {
      return publicResponse;
    }

    const authResponse = await handleAuthRoute(request, pathSegments);
    if (authResponse) {
      return authResponse;
    }

    const matched = matchRoute(request.method, pathSegments);
    if (!matched) {
      throw new NotFoundError("Route not found");
    }

    const { route, params } = matched;

    if ("public" in route && route.public) {
      const publicHandler = route.handler as PublicHandler;
      return publicHandler(request, { user: null, ...meta }, params);
    }

    const user = await requireUser(request);
    return route.handler(request, { user, ...meta }, params);
  } catch (error) {
    if (error instanceof ApiError) {
      return errorResponse(error);
    }
    return errorResponse(error);
  }
}
