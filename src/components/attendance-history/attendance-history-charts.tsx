"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatShortDate } from "@/lib/attendance-history/utils";
import { cn } from "@/lib/utils";
import type {
  AttendanceDailyChartPoint,
  AttendanceStatusStats,
} from "@/types/attendance-history";

const trendConfig = {
  present: { label: "Present", color: "var(--chart-2)" },
  absent: { label: "Absent", color: "var(--chart-5)" },
  late: { label: "Late", color: "var(--chart-4)" },
  proxy: { label: "Proxy", color: "var(--chart-1)" },
} satisfies ChartConfig;

const statusPieConfig = {
  present: { label: "Present", color: "hsl(152, 69%, 45%)" },
  absent: { label: "Absent", color: "hsl(350, 80%, 58%)" },
  late: { label: "Late", color: "hsl(38, 92%, 50%)" },
  proxy: { label: "Proxy", color: "hsl(292, 84%, 61%)" },
} satisfies ChartConfig;

interface AttendanceHistoryChartsProps {
  chartData: AttendanceDailyChartPoint[];
  stats: AttendanceStatusStats;
  className?: string;
}

export function AttendanceHistoryCharts({
  chartData,
  stats,
  className,
}: AttendanceHistoryChartsProps) {
  const pieData = [
    { name: "present", value: stats.present, fill: "var(--color-present)" },
    { name: "absent", value: stats.absent, fill: "var(--color-absent)" },
    { name: "late", value: stats.late, fill: "var(--color-late)" },
    { name: "proxy", value: stats.proxySuspicion, fill: "var(--color-proxy)" },
  ].filter((item) => item.value > 0);

  const trendData = chartData.map((point) => ({
    ...point,
    label: formatShortDate(point.date),
  }));

  return (
    <div className={cn("grid gap-6 lg:grid-cols-5", className)}>
      <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5 lg:col-span-3">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Daily attendance trend</h3>
          <p className="dashboard-muted text-xs">
            Present, absent, late, and proxy flags over time
          </p>
        </div>
        <ChartContainer
          config={trendConfig}
          className="dashboard-chart h-[280px] w-full"
        >
          <BarChart
            data={trendData}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
            />
            <YAxis tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="present"
              stackId="a"
              fill="var(--color-present)"
              radius={[0, 0, 0, 0]}
            />
            <Bar dataKey="late" stackId="a" fill="var(--color-late)" />
            <Bar dataKey="proxy" stackId="a" fill="var(--color-proxy)" />
            <Bar
              dataKey="absent"
              stackId="a"
              fill="var(--color-absent)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </div>

      <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5 lg:col-span-2">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Status breakdown</h3>
          <p className="dashboard-muted text-xs">
            Distribution across filtered records
          </p>
        </div>
        <ChartContainer
          config={statusPieConfig}
          className="dashboard-chart mx-auto h-[280px] w-full max-w-[280px]"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={2}
              strokeWidth={0}
            >
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="name" />} />
          </PieChart>
        </ChartContainer>
      </div>
    </div>
  );
}
