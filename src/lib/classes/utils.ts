import type { ClassItem, DayOfWeek, ScheduleSlot } from "@/types/class";
import { DAYS_OF_WEEK } from "@/types/class";

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime12h(start)} – ${formatTime12h(end)}`;
}

function formatTime12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const hours = h ?? 0;
  const minutes = m ?? 0;
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function filterClasses(
  classes: ClassItem[],
  search: string,
  statusFilter: "all" | ClassItem["status"],
): ClassItem[] {
  const query = search.trim().toLowerCase();

  return classes.filter((cls) => {
    if (statusFilter !== "all" && cls.status !== statusFilter) return false;
    if (!query) return true;

    return (
      cls.name.toLowerCase().includes(query) ||
      cls.code.toLowerCase().includes(query) ||
      cls.department.toLowerCase().includes(query) ||
      cls.section.toLowerCase().includes(query)
    );
  });
}

export function getScheduleForDay(
  schedule: ScheduleSlot[],
  day: DayOfWeek,
): ScheduleSlot[] {
  return schedule
    .filter((slot) => slot.day === day)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

export function getNextClassDay(schedule: ScheduleSlot[]): DayOfWeek | null {
  const today = new Date().getDay();
  const dayIndexMap: Record<number, DayOfWeek> = {
    1: "monday",
    2: "tuesday",
    3: "wednesday",
    4: "thursday",
    5: "friday",
    6: "saturday",
  };

  const todayKey = dayIndexMap[today];
  if (todayKey && schedule.some((s) => s.day === todayKey)) return todayKey;

  for (const day of DAYS_OF_WEEK) {
    if (schedule.some((s) => s.day === day)) return day;
  }

  return null;
}

export const CALENDAR_START_HOUR = 8;
export const CALENDAR_END_HOUR = 18;
export const CALENDAR_SLOT_HEIGHT = 48;

export function getCalendarPosition(startTime: string, endTime: string) {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const gridStart = CALENDAR_START_HOUR * 60;
  const totalMinutes = (CALENDAR_END_HOUR - CALENDAR_START_HOUR) * 60;

  const top =
    ((startMinutes - gridStart) / totalMinutes) *
    ((CALENDAR_END_HOUR - CALENDAR_START_HOUR) * CALENDAR_SLOT_HEIGHT);
  const height =
    ((endMinutes - startMinutes) / totalMinutes) *
    ((CALENDAR_END_HOUR - CALENDAR_START_HOUR) * CALENDAR_SLOT_HEIGHT);

  return {
    top: Math.max(0, top),
    height: Math.max(CALENDAR_SLOT_HEIGHT / 2, height),
  };
}
