"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock3, UserX } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";
import { Badge } from "@/components/ui/badge";
import { attendanceReportingApi } from "@/lib/api/attendance-reporting";

function statusIcon(status: string) {
  switch (status.toLowerCase()) {
    case "present":
      return <CheckCircle2 className="size-4 text-emerald-400" />;
    case "late":
      return <Clock3 className="size-4 text-amber-400" />;
    default:
      return <UserX className="size-4 text-rose-400" />;
  }
}

export function RecentAttendance() {
  const { data, isLoading } = useQuery({
    queryKey: ["attendance", "reporting", "history", "dashboard-recent"],
    queryFn: () => attendanceReportingApi.getHistory({}),
  });

  const items = (data?.items ?? []).slice(0, 8);

  if (isLoading) {
    return (
      <div className="min-h-[12rem] animate-pulse rounded-xl bg-white/5" />
    );
  }

  if (items.length === 0) {
    return (
      <DataEmptyState
        title="No recent check-ins"
        description="Student attendance check-ins from your sessions will be listed here."
      />
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-3">
            {statusIcon(item.status)}
            <div className="min-w-0">
              <p className="truncate font-medium text-sm">
                {item.student_name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {item.class_code} · {item.subject_name} · {item.session_date}{" "}
                {item.session_time}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="shrink-0 border-white/10 capitalize"
          >
            {item.status}
          </Badge>
        </div>
      ))}
    </div>
  );
}
