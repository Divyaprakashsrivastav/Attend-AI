"use client";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function AttendanceChart() {
  return (
    <DataEmptyState
      title="No attendance data"
      description="Weekly attendance trends will be charted here after sessions are recorded."
      className="min-h-[16rem]"
    />
  );
}
