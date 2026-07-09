"use client";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function RecentActivity() {
  return (
    <DataEmptyState
      title="No recent activity"
      description="Attendance events and class updates will show up here."
    />
  );
}
