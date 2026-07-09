"use client";

import { getClassColorStyles } from "@/lib/classes/colors";
import {
  CALENDAR_END_HOUR,
  CALENDAR_SLOT_HEIGHT,
  CALENDAR_START_HOUR,
  formatTimeRange,
  getCalendarPosition,
} from "@/lib/classes/utils";
import { cn } from "@/lib/utils";
import type { ClassItem, Subject } from "@/types/class";
import { DAY_LABELS, DAYS_OF_WEEK } from "@/types/class";

interface ClassCalendarViewProps {
  classes: ClassItem[];
  getSubject: (id: string) => Subject | undefined;
}

const HOURS = Array.from(
  { length: CALENDAR_END_HOUR - CALENDAR_START_HOUR },
  (_, i) => CALENDAR_START_HOUR + i,
);

export function ClassCalendarView({
  classes,
  getSubject,
}: ClassCalendarViewProps) {
  const activeClasses = classes.filter((c) => c.status === "active");

  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <div className="min-w-[640px]">
        <div className="grid grid-cols-[56px_repeat(6,1fr)] border-b border-white/10">
          <div className="p-2" />
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="border-l border-white/10 p-2 text-center text-xs font-medium text-muted-foreground"
            >
              {DAY_LABELS[day]}
            </div>
          ))}
        </div>

        <div className="relative grid grid-cols-[56px_repeat(6,1fr)]">
          <div className="border-r border-white/10">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="flex h-12 items-start justify-end border-b border-white/5 pr-2 pt-1 text-[10px] text-muted-foreground"
              >
                {hour > 12 ? hour - 12 : hour}
                {hour >= 12 ? "PM" : "AM"}
              </div>
            ))}
          </div>

          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="relative border-r border-white/10 last:border-r-0"
              style={{
                height:
                  (CALENDAR_END_HOUR - CALENDAR_START_HOUR) *
                  CALENDAR_SLOT_HEIGHT,
              }}
            >
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="absolute inset-x-0 border-b border-white/5"
                  style={{
                    top: (hour - CALENDAR_START_HOUR) * CALENDAR_SLOT_HEIGHT,
                    height: CALENDAR_SLOT_HEIGHT,
                  }}
                />
              ))}

              {activeClasses.flatMap((cls) => {
                const colors = getClassColorStyles(cls.color);
                return cls.schedule
                  .filter((slot) => slot.day === day)
                  .map((slot) => {
                    const subject = getSubject(slot.subjectId);
                    const { top, height } = getCalendarPosition(
                      slot.startTime,
                      slot.endTime,
                    );

                    return (
                      <div
                        key={slot.id}
                        className={cn(
                          "absolute inset-x-1 overflow-hidden rounded-md border px-1.5 py-1",
                          colors.bg,
                          colors.border,
                        )}
                        style={{ top, height: height - 2 }}
                        title={`${cls.name} — ${subject?.name ?? ""}`}
                      >
                        <p
                          className={cn(
                            "truncate text-[10px] font-semibold leading-tight",
                            colors.text,
                          )}
                        >
                          {cls.code}
                        </p>
                        <p className="truncate text-[9px] text-muted-foreground">
                          {subject?.code}
                        </p>
                        <p className="truncate text-[9px] tabular-nums text-muted-foreground">
                          {formatTimeRange(slot.startTime, slot.endTime)}
                        </p>
                      </div>
                    );
                  });
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
