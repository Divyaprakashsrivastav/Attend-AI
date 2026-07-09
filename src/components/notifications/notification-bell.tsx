"use client";

import { useMemo, useState } from "react";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { NotificationList } from "@/components/notifications/notification-list";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DASHBOARD_ROUTES } from "@/constants/dashboard";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import {
  useDeleteNotification,
  useMarkNotificationsRead,
  useNotifications,
  useNotificationsRealtime,
} from "@/hooks/use-notifications";
import { useUserRole } from "@/providers/auth-provider";
import {
  NOTIFICATION_TYPE_LABELS,
  type NotificationItem,
  type NotificationType,
} from "@/types/notifications";

const FILTERS = [
  "ALL",
  "ATTENDANCE",
  "ASSIGNMENT",
  "REPORT",
  "WARNING",
  "ANNOUNCEMENT",
] as const;

type NotificationFilter = (typeof FILTERS)[number];

export function NotificationBell() {
  useNotificationsRealtime();

  const router = useRouter();
  const role = useUserRole();
  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationsRead();
  const deleteNotification = useDeleteNotification();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>("ALL");

  const payload = notificationsQuery.data;
  const unreadCount = payload?.unreadCount ?? 0;
  const items = useMemo(() => payload?.items ?? [], [payload?.items]);
  const filtered = useMemo(
    () =>
      filter === "ALL" ? items : items.filter((item) => item.type === filter),
    [filter, items],
  );

  async function handleMarkRead(item: NotificationItem) {
    try {
      await markRead.mutateAsync({ notificationIds: [item.id] });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to mark as read",
      );
    }
  }

  async function handleDelete(item: NotificationItem) {
    try {
      await deleteNotification.mutateAsync(item.id);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete notification",
      );
    }
  }

  async function handleItemClick(item: NotificationItem) {
    if (!item.isRead) {
      void markRead
        .mutateAsync({ notificationIds: [item.id] })
        .catch(() => null);
    }
    const href = getNotificationHref(item.type, role);
    if (href) {
      setOpen(false);
      router.push(href);
    }
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative size-9"
            onClick={() => setOpen(true)}
            aria-label="Notifications"
          >
            <Bell className="size-4" />
            {unreadCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-cyan-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Notifications</TooltipContent>
      </Tooltip>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="border-white/10 bg-zinc-950/95 p-0 sm:max-w-md">
          <SheetHeader className="border-b border-white/10 px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle>Notification Center</SheetTitle>
                <SheetDescription>
                  {unreadCount} unread notification
                  {unreadCount === 1 ? "" : "s"}
                </SheetDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void markRead.mutateAsync({ markAll: true })}
                disabled={!unreadCount || markRead.isPending}
              >
                Mark all read
              </Button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-hidden px-5 py-4">
            <Tabs
              value={filter}
              onValueChange={(value) => setFilter(value as NotificationFilter)}
              className="h-full"
            >
              <TabsList
                variant="line"
                className="mb-4 flex w-full flex-wrap justify-start"
              >
                {FILTERS.map((item) => (
                  <TabsTrigger key={item} value={item}>
                    {item === "ALL"
                      ? "All"
                      : NOTIFICATION_TYPE_LABELS[item as NotificationType]}
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="max-h-[calc(100vh-12rem)] overflow-y-auto pr-1">
                <NotificationList
                  items={filtered}
                  emptyTitle="No notifications"
                  emptyDescription="Attendance alerts, assignment reminders, and reports will appear here."
                  onItemClick={handleItemClick}
                  onMarkRead={handleMarkRead}
                  onDelete={handleDelete}
                />
              </div>
            </Tabs>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function getNotificationHref(
  type: NotificationType,
  role: ReturnType<typeof useUserRole>,
) {
  if (role === "student") {
    if (type === "ATTENDANCE" || type === "REPORT") {
      return STUDENT_DASHBOARD_ROUTES.attendance;
    }
    if (type === "ASSIGNMENT") {
      return STUDENT_DASHBOARD_ROUTES.assignments;
    }
    return null;
  }

  if (type === "REPORT") return DASHBOARD_ROUTES.reports;
  if (type === "ASSIGNMENT") return DASHBOARD_ROUTES.assignments;
  if (type === "ATTENDANCE") return DASHBOARD_ROUTES.teacherAttendanceSession;
  return null;
}
