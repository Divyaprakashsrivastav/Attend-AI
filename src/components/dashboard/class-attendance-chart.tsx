"use client";

import { BarChart3 } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function ClassAttendanceChart({ className }: { className?: string }) {
  return (
    <DataEmptyState
      title="No class attendance data"
      description="Attendance breakdown by class will appear after you run sessions."
      icon={BarChart3}
      className={className}
    />
  );
}
