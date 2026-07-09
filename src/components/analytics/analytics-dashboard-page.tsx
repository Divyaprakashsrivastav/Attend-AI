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
import { BarChart3, Sparkles } from "lucide-react";

import { AnalyticsDashboardSkeleton } from "@/components/analytics/analytics-dashboard-skeleton";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useAnalyticsDashboard } from "@/hooks/use-analytics-dashboard";

const trendConfig = {
  attendance_percentage: { label: "Attendance %", color: "var(--chart-2)" },
  sessions: { label: "Sessions", color: "var(--chart-1)" },
} satisfies ChartConfig;

const distributionConfig = {
  present: { label: "Present", color: "hsl(152, 69%, 45%)" },
  absent: { label: "Absent", color: "hsl(350, 80%, 58%)" },
  late: { label: "Late", color: "hsl(38, 92%, 50%)" },
  proxy: { label: "Proxy", color: "hsl(292, 84%, 61%)" },
} satisfies ChartConfig;

export function AnalyticsDashboardPage() {
  const analytics = useAnalyticsDashboard();

  if (analytics.isLoading) {
    return <AnalyticsDashboardSkeleton />;
  }

  const data = analytics.data;
  const trend = data?.trends[analytics.period] ?? [];
  const distribution = [
    {
      name: "present",
      value: data?.distribution.present ?? 0,
      fill: "var(--color-present)",
    },
    {
      name: "absent",
      value: data?.distribution.absent ?? 0,
      fill: "var(--color-absent)",
    },
    {
      name: "late",
      value: data?.distribution.late ?? 0,
      fill: "var(--color-late)",
    },
    {
      name: "proxy",
      value: data?.distribution.proxy_suspicion ?? 0,
      fill: "var(--color-proxy)",
    },
  ].filter((item) => item.value > 0);

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-violet-500/30 bg-violet-500/10 text-violet-300"
            >
              <Sparkles className="mr-1 size-3" />
              Institutional insights
            </Badge>
          </div>
          <div className="mb-1 flex items-center gap-2">
            <BarChart3 className="size-5 text-violet-400" />
            <h1 className="dashboard-heading text-2xl md:text-3xl">
              Analytics Dashboard
            </h1>
          </div>
          <p className="dashboard-subheading">
            Attendance trends, proxy intelligence, BLE sessions, and AI
            verification metrics
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard
          label="Average"
          value={`${data?.average_attendance ?? 0}%`}
        />
        <MetricCard label="Daily" value={`${data?.daily_attendance ?? 0}%`} />
        <MetricCard label="Weekly" value={`${data?.weekly_attendance ?? 0}%`} />
        <MetricCard
          label="Monthly"
          value={`${data?.monthly_attendance ?? 0}%`}
        />
        <MetricCard label="Yearly" value={`${data?.yearly_attendance ?? 0}%`} />
        <MetricCard
          label="Sessions"
          value={String(data?.total_sessions ?? 0)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          title="Attendance Trend"
          description="Daily, weekly, monthly, or yearly attendance averages"
          className="lg:col-span-2"
        >
          <div className="mb-4 flex gap-2">
            {(["daily", "weekly", "monthly", "yearly"] as const).map(
              (period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => analytics.setPeriod(period)}
                  className={
                    analytics.period === period
                      ? "rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-200"
                      : "rounded-lg border border-white/10 px-3 py-1 text-xs text-muted-foreground"
                  }
                >
                  {period}
                </button>
              ),
            )}
          </div>
          <ChartContainer
            config={trendConfig}
            className="dashboard-chart h-[300px] w-full"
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
        </DashboardCard>

        <DashboardCard
          title="Status Distribution"
          description="How finalized attendance records are distributed"
        >
          <ChartContainer
            config={distributionConfig}
            className="dashboard-chart mx-auto h-[300px] w-full max-w-[280px]"
          >
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={distribution}
                dataKey="value"
                nameKey="name"
                innerRadius={58}
                outerRadius={88}
                strokeWidth={0}
              >
                {distribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        </DashboardCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardCard
          title="Top Absentees"
          description="Students with the highest number of absences"
        >
          <div className="space-y-3">
            {(data?.top_absentees ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Top absentee insights will appear after attendance is recorded.
              </p>
            ) : (
              data?.top_absentees.map((student) => (
                <div
                  key={student.student_id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{student.student_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {student.roll_number} · {student.total_sessions} sessions
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-rose-300">
                      {student.absences} absences
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {student.attendance_percentage}% attendance
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Top Classes"
          description="Highest attendance performers by class"
        >
          <div className="space-y-3">
            {(data?.top_classes ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Class rankings will populate after sessions are finalized.
              </p>
            ) : (
              data?.top_classes.map((classItem) => (
                <div
                  key={classItem.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <p className="font-medium">{classItem.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {classItem.secondary}
                  </p>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
