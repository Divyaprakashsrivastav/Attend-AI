"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { NotificationList } from "@/components/notifications/notification-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClasses } from "@/hooks/use-classes";
import {
  useDeleteNotification,
  useMarkNotificationsRead,
  useNotifications,
  useSendNotification,
} from "@/hooks/use-notifications";
import {
  NOTIFICATION_TYPE_LABELS,
  type NotificationType,
} from "@/types/notifications";

export function TeacherNotifications() {
  const classesQuery = useClasses();
  const notificationsQuery = useNotifications();
  const sendNotification = useSendNotification();
  const markRead = useMarkNotificationsRead();
  const deleteNotification = useDeleteNotification();

  const classes = useMemo(() => classesQuery.data ?? [], [classesQuery.data]);
  const items = useMemo(
    () => notificationsQuery.data?.items ?? [],
    [notificationsQuery.data?.items],
  );
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<NotificationType>("ANNOUNCEMENT");

  const latest = useMemo(() => items.slice(0, 3), [items]);

  useEffect(() => {
    if (!courseId && classes[0]?.id) {
      setCourseId(classes[0].id);
    }
  }, [classes, courseId]);

  async function handleSend() {
    if (!courseId || !title.trim() || !message.trim()) {
      toast.error("Class, title, and message are required");
      return;
    }
    try {
      const response = await sendNotification.mutateAsync({
        course_id: courseId,
        title: title.trim(),
        message: message.trim(),
        type,
      });
      toast.success(`Sent to ${response.recipientCount} enrolled students`);
      setTitle("");
      setMessage("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send notification",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="space-y-3">
          <Field label="Target class">
            <Select
              value={courseId}
              onValueChange={setCourseId}
              disabled={!classes.length}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    classes.length ? "Select a class" : "No classes available"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {classes.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <Field label="Title">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Attendance Started"
              />
            </Field>
            <Field label="Category">
              <Select
                value={type}
                onValueChange={(value) => setType(value as NotificationType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(NOTIFICATION_TYPE_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Message">
            <textarea
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
              placeholder="Attendance for Data Structures has started. Click to join."
            />
          </Field>

          <Button
            type="button"
            className="w-full"
            onClick={() => void handleSend()}
            disabled={sendNotification.isPending || !classes.length}
          >
            Send notification
          </Button>
        </div>
      </div>

      <NotificationList
        items={latest}
        compact
        emptyTitle="No personal notifications"
        emptyDescription="Attendance automations and broadcast activity will appear here when available."
        onMarkRead={(item) =>
          void markRead.mutateAsync({ notificationIds: [item.id] })
        }
        onDelete={(item) => void deleteNotification.mutateAsync(item.id)}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
