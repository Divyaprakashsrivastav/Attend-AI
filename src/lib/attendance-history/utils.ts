import type { AttendanceStatus } from "@/types/attendance-history";

export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  "proxy-suspicion": "Proxy suspicion",
};

export function formatSessionDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatTimelineDate(isoDate: string): string {
  const today = new Date();
  const target = new Date(`${isoDate}T12:00:00`);
  const diffDays = Math.round(
    (today.setHours(0, 0, 0, 0) - target.setTime(target.setHours(0, 0, 0, 0))) /
      86_400_000,
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatSessionDate(isoDate);
}
