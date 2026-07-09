import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api/client";
import type {
  DeleteNotificationResponse,
  MarkNotificationsReadResponse,
  NotificationListResponse,
  SendNotificationResponse,
  SendNotificationValues,
} from "@/types/notifications";

export const notificationsApi = {
  list: () => apiGet<NotificationListResponse>("/notifications"),

  send: (values: SendNotificationValues) =>
    apiPost<SendNotificationResponse>("/notifications/send", values),

  markRead: (notificationIds: string[] = [], markAll = false) =>
    apiPatch<MarkNotificationsReadResponse>("/notifications/read", {
      notificationIds,
      markAll,
    }),

  remove: (notificationId: string) =>
    apiDelete<DeleteNotificationResponse>(`/notifications/${notificationId}`),
};
