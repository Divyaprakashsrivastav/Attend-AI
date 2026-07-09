"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { attendanceReportingApi } from "@/lib/api/attendance-reporting";

export function useAnalyticsDashboard() {
  const [period, setPeriod] = useState<
    "daily" | "weekly" | "monthly" | "yearly"
  >("monthly");
  const analyticsQuery = useQuery({
    queryKey: ["attendance", "reporting", "analytics"],
    queryFn: attendanceReportingApi.getAnalytics,
  });

  return {
    period,
    setPeriod,
    isLoading: analyticsQuery.isLoading,
    data: analyticsQuery.data,
    liveSessions: analyticsQuery.data?.live_sessions ?? 0,
  };
}

export type AnalyticsDashboardState = ReturnType<typeof useAnalyticsDashboard>;
