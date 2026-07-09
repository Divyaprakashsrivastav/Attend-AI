export type NotificationType =
  "ATTENDANCE" | "ASSIGNMENT" | "REPORT" | "WARNING" | "ANNOUNCEMENT";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  unreadCount: number;
  items: NotificationItem[];
}

export interface SendNotificationValues {
  course_id: string;
  title: string;
  message: string;
  type: NotificationType;
}

export interface SendNotificationResponse {
  recipientCount: number;
  unreadCount: number;
}

export interface MarkNotificationsReadResponse {
  unreadCount: number;
  notificationIds: string[];
}

export interface DeleteNotificationResponse {
  unreadCount: number;
  deletedId: string;
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  ATTENDANCE: "Attendance",
  ASSIGNMENT: "Assignments",
  REPORT: "Reports",
  WARNING: "Warnings",
  ANNOUNCEMENT: "Announcements",
};
