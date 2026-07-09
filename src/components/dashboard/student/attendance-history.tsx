"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useStudentAttendanceReport } from "@/hooks/use-student-attendance-report";

export function AttendanceHistory() {
  const { data, isLoading } = useStudentAttendanceReport();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const recent = data?.records.slice(0, 5) ?? [];

  if (recent.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Your recent class attendance will appear here after you join a session.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {recent.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
        >
          <div>
            <p className="font-medium">{item.class_name}</p>
            <p className="text-xs text-muted-foreground">
              {item.subject_name} · {item.session_date}
            </p>
          </div>
          <span
            className={
              item.status === "PRESENT"
                ? "text-emerald-400"
                : item.status === "LATE"
                  ? "text-amber-400"
                  : "text-rose-400"
            }
          >
            {item.status}
          </span>
        </div>
      ))}
    </div>
  );
}
