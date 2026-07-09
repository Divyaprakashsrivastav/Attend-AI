"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudentAttendanceReport } from "@/hooks/use-student-attendance-report";

const chartConfig = {
  attendance_percentage: {
    label: "Attendance %",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function StudentWeeklyChart() {
  const { data, isLoading } = useStudentAttendanceReport();

  if (isLoading) {
    return <Skeleton className="h-56 w-full rounded-xl" />;
  }

  const trend = (data?.monthly_trend ?? []).slice(-6);

  if (trend.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Your attendance trend will appear after classes are recorded.
      </p>
    );
  }

  return (
    <ChartContainer
      config={chartConfig}
      className="dashboard-chart h-56 w-full"
    >
      <BarChart data={trend} margin={{ top: 8, right: 8, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} />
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
