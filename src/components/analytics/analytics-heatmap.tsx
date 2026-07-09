"use client";

import { CalendarDays } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function AnalyticsHeatmap() {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold">Attendance heatmap</h3>
        <p className="dashboard-muted text-xs">
          12-week daily attendance intensity across all classes
        </p>
      </div>

      <DataEmptyState
        title="No heatmap data"
        description="Daily attendance intensity will appear after sessions are recorded."
        icon={CalendarDays}
        className="min-h-[12rem]"
      />
    </div>
  );
}
