"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useQuery } from "@tanstack/react-query";

import { DataEmptyState } from "@/components/ui/data-empty-state";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { attendanceReportingApi } from "@/lib/api/attendance-reporting";

const chartConfig = {
  attendance_percentage: {
    label: "Attendance %",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export function MonthlyAttendanceChart() {
  const { data, isLoading } = useQuery({
    queryKey: ["attendance", "reporting", "analytics"],
    queryFn: attendanceReportingApi.getAnalytics,
  });

  const trend = data?.trends.monthly ?? [];

  if (isLoading) {
    return (
      <div className="min-h-[14rem] animate-pulse rounded-xl bg-white/5" />
    );
  }

  if (trend.length === 0) {
    return (
      <DataEmptyState
        title="No monthly trends"
        description="Monthly attendance trends will appear once enough sessions are recorded."
        className="min-h-[14rem]"
      />
    );
  }

  return (
    <ChartContainer
      config={chartConfig}
      className="dashboard-chart h-[14rem] w-full"
    >
      <BarChart data={trend} margin={{ top: 8, right: 8, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} domain={[0, 100]} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar
          dataKey="attendance_percentage"
          fill="var(--color-attendance_percentage)"
          radius={[8, 8, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}
