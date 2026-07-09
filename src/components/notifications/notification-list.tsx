"use client";

import { CheckCheck, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import {
  NOTIFICATION_TYPE_LABELS,
  type NotificationItem,
} from "@/types/notifications";

interface NotificationListProps {
  items: NotificationItem[];
  emptyTitle: string;
  emptyDescription: string;
  compact?: boolean;
  onItemClick?: (item: NotificationItem) => void;
  onMarkRead?: (item: NotificationItem) => void;
  onDelete?: (item: NotificationItem) => void;
}

function formatRelativeTime(value: string) {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const minutes = Math.round(diffMs / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  return formatter.format(days, "day");
}

export function NotificationList({
  items,
  emptyTitle,
  emptyDescription,
  compact = false,
  onItemClick,
  onMarkRead,
  onDelete,
}: NotificationListProps) {
  if (items.length === 0) {
    return (
      <DataEmptyState
        title={emptyTitle}
        description={emptyDescription}
        className={compact ? "py-8" : undefined}
      />
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className={`rounded-2xl border p-3 transition ${
            item.isRead
              ? "border-white/10 bg-white/5"
              : "border-violet-500/30 bg-violet-500/10"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onItemClick?.(item)}
              className="min-w-0 flex-1 text-left"
            >
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-white">
                  {item.title}
                </p>
                <Badge className={badgeClassName(item.type)} variant="outline">
                  {NOTIFICATION_TYPE_LABELS[item.type]}
                </Badge>
                {!item.isRead ? (
                  <span className="inline-flex size-2 rounded-full bg-cyan-400" />
                ) : null}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.message}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {formatRelativeTime(item.createdAt)}
              </p>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              {!item.isRead && onMarkRead ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => onMarkRead(item)}
                >
                  <CheckCheck className="size-4" />
                </Button>
              ) : null}
              {onDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => onDelete(item)}
                >
                  <Trash2 className="size-4 text-red-300" />
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function badgeClassName(type: NotificationItem["type"]) {
  switch (type) {
    case "ATTENDANCE":
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
    case "ASSIGNMENT":
      return "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300";
    case "REPORT":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "WARNING":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "ANNOUNCEMENT":
    default:
      return "border-violet-500/30 bg-violet-500/10 text-violet-300";
  }
}
