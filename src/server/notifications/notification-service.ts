import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/server/auth/types";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import type {
  DeleteNotificationResponse,
  MarkNotificationsReadResponse,
  NotificationItem,
  NotificationListResponse,
  NotificationType,
  SendNotificationResponse,
} from "@/types/notifications";

function serializeNotification(notification: {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}): NotificationItem {
  return {
    id: notification.id,
    title: notification.title,
    message: notification.message,
    type: notification.type as NotificationType,
    isRead: notification.isRead,
    createdAt: notification.createdAt.toISOString(),
    updatedAt: notification.updatedAt.toISOString(),
  };
}

async function requireTeacher(user: AuthUser) {
  if (!user.roles.includes("teacher") && !user.roles.includes("admin")) {
    throw new ForbiddenError("Teacher access required");
  }
  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id },
  });
  if (!teacher) {
    throw new NotFoundError("Teacher profile not found");
  }
  return teacher;
}

function parseNotificationType(value: string): NotificationType {
  const normalized = value.toUpperCase().trim();
  const allowed: NotificationType[] = [
    "ATTENDANCE",
    "ASSIGNMENT",
    "REPORT",
    "WARNING",
    "ANNOUNCEMENT",
  ];
  if (!allowed.includes(normalized as NotificationType)) {
    throw new ValidationError("Invalid notification type");
  }
  return normalized as NotificationType;
}

export async function listNotifications(
  user: AuthUser,
): Promise<NotificationListResponse> {
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
  ]);

  return {
    unreadCount,
    items: items.map(serializeNotification),
  };
}

export async function sendToCourse(
  user: AuthUser,
  input: {
    courseId: string;
    title: string;
    message: string;
    type: string;
  },
): Promise<SendNotificationResponse> {
  const teacher = await requireTeacher(user);
  const course = await prisma.course.findFirst({
    where: { id: input.courseId, teacherId: teacher.id },
  });
  if (!course) {
    throw new NotFoundError("Class not found");
  }

  const notificationType = parseNotificationType(input.type);
  const enrollments = await prisma.enrollment.findMany({
    where: { courseId: course.id },
    include: { student: { include: { user: true } } },
  });

  const recipientUserIds = enrollments.map(
    (enrollment) => enrollment.student.userId,
  );
  if (recipientUserIds.length > 0) {
    await prisma.notification.createMany({
      data: recipientUserIds.map((userId) => ({
        userId,
        title: input.title.trim(),
        message: input.message.trim(),
        type: notificationType,
      })),
    });
  }

  return {
    recipientCount: recipientUserIds.length,
    unreadCount: 0,
  };
}

export async function markRead(
  user: AuthUser,
  notificationIds: string[],
  markAll: boolean,
): Promise<MarkNotificationsReadResponse> {
  if (notificationIds.length === 0 && !markAll) {
    throw new ValidationError("notificationIds or markAll is required");
  }

  let updatedIds: string[] = [];

  if (markAll) {
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id, isRead: false },
      select: { id: true },
    });
    updatedIds = notifications.map((item) => item.id);
    if (updatedIds.length > 0) {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    }
  } else {
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id, id: { in: notificationIds } },
      select: { id: true },
    });
    updatedIds = notifications.map((item) => item.id);
    if (updatedIds.length > 0) {
      await prisma.notification.updateMany({
        where: { userId: user.id, id: { in: updatedIds } },
        data: { isRead: true },
      });
    }
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return { unreadCount, notificationIds: updatedIds };
}

export async function deleteNotification(
  user: AuthUser,
  notificationId: string,
): Promise<DeleteNotificationResponse> {
  const deleted = await prisma.notification.deleteMany({
    where: { id: notificationId, userId: user.id },
  });
  if (deleted.count === 0) {
    throw new NotFoundError("Notification not found");
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return { unreadCount, deletedId: notificationId };
}
