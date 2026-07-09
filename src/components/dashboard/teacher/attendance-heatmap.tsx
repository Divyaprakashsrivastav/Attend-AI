"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { DataEmptyState } from "@/components/ui/data-empty-state";
import { attendanceReportingApi } from "@/lib/api/attendance-reporting";

function intensityClass(percentage: number) {
  if (percentage >= 90) return "bg-emerald-500/80";
  if (percentage >= 75) return "bg-emerald-500/50";
  if (percentage >= 60) return "bg-amber-500/50";
  if (percentage > 0) return "bg-rose-500/50";
  return "bg-white/10";
}

export function AttendanceHeatmap() {
  const { data, isLoading } = useQuery({
    queryKey: ["attendance", "reporting", "analytics"],
    queryFn: attendanceReportingApi.getAnalytics,
  });

  const cells = useMemo(() => {
    const daily = data?.trends.daily ?? [];
    return daily.slice(-84);
  }, [data?.trends.daily]);

  if (isLoading) {
    return (
      <div className="min-h-[12rem] animate-pulse rounded-xl bg-white/5" />
    );
  }

  if (cells.length === 0) {
    return (
      <DataEmptyState
        title="No heatmap data"
        description="A 12-week attendance heatmap will render after sessions accumulate."
        className="min-h-[12rem]"
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-12 gap-1">
        {cells.map((cell) => (
          <div
            key={cell.label}
            title={`${cell.label}: ${cell.attendance_percentage}%`}
            className={`aspect-square rounded-sm ${intensityClass(cell.attendance_percentage)}`}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Last {cells.length} session days · darker green means higher attendance
      </p>
    </div>
  );
}
