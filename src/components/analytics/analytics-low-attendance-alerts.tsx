"use client";

import { AlertTriangle } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function AnalyticsLowAttendanceAlerts() {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="mb-4 flex items-center gap-2">
        <AlertTriangle className="size-4 text-rose-400" />
        <div>
          <h3 className="text-sm font-semibold">Low attendance alerts</h3>
          <p className="dashboard-muted text-xs">
            Classes and students below threshold
          </p>
        </div>
      </div>

      <DataEmptyState
        title="No alerts"
        description="Low attendance alerts will appear when classes fall below your threshold."
        icon={AlertTriangle}
        className="min-h-[12rem]"
      />
    </div>
  );
}
