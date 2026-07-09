"use client";

import { toast } from "sonner";

import { NotificationList } from "@/components/notifications/notification-list";
import {
  useDeleteNotification,
  useMarkNotificationsRead,
  useNotifications,
} from "@/hooks/use-notifications";

export function StudentNotifications() {
  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationsRead();
  const deleteNotification = useDeleteNotification();

  return (
    <NotificationList
      items={(notificationsQuery.data?.items ?? []).slice(0, 4)}
      compact
      emptyTitle="No notifications"
      emptyDescription="Class updates, attendance confirmations, and assignment reminders will show here."
      onMarkRead={(item) => {
        void markRead
          .mutateAsync({ notificationIds: [item.id] })
          .catch((error: Error) => {
            toast.error(error.message || "Failed to mark notification as read");
          });
      }}
      onDelete={(item) => {
        void deleteNotification.mutateAsync(item.id).catch((error: Error) => {
          toast.error(error.message || "Failed to delete notification");
        });
      }}
    />
  );
}
