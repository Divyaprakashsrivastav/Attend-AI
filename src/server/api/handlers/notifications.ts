import {
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import * as notificationService from "@/server/notifications/notification-service";
import type { SendNotificationValues } from "@/types/notifications";

export const listNotifications: AuthenticatedHandler = (_request, context) =>
  handleRequest(async () => {
    const response = await notificationService.listNotifications(context.user);
    return jsonResponse(response);
  });

export const sendNotification: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<SendNotificationValues>(request);
    const response = await notificationService.sendToCourse(context.user, {
      courseId: body.course_id,
      title: body.title,
      message: body.message,
      type: body.type,
    });
    return jsonResponse(response);
  });

export const markNotificationsRead: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{
      notificationIds?: string[];
      markAll?: boolean;
    }>(request);
    const response = await notificationService.markRead(
      context.user,
      body.notificationIds ?? [],
      body.markAll ?? false,
    );
    return jsonResponse(response);
  });

export const deleteNotification: AuthenticatedHandler = (
  _request,
  context,
  params,
) =>
  handleRequest(async () => {
    const response = await notificationService.deleteNotification(
      context.user,
      params.notificationId ?? "",
    );
    return jsonResponse(response);
  });
