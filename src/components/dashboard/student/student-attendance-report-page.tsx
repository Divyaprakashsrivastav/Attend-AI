"use client";

import type { ComponentType } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { CalendarDays, GraduationCap, TrendingUp } from "lucide-react";

import { DashboardCard } from "@/components/dashboard/dashboard-card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudentAttendanceReport } from "@/hooks/use-student-attendance-report";

const trendConfig = {
  attendance_percentage: {
    label: "Attendance %",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function StudentAttendanceReportPage() {
  const { data, isLoading } = useStudentAttendanceReport();

  if (isLoading) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const monthlyTrend = data?.monthly_trend ?? [];
  const subjects = data?.subject_breakdown ?? [];
  const recent = data?.recent_sessions ?? [];
  const calendar = data?.calendar ?? [];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Overall attendance"
          value={`${data?.overall_attendance ?? 0}%`}
          description="Across all finalized class sessions"
          icon={TrendingUp}
        />
        <MetricCard
          title="Sessions attended"
          value={String(
            data?.records.filter((item) => item.status === "PRESENT").length ??
              0,
          )}
          description={`${data?.total_sessions ?? 0} total sessions on record`}
          icon={GraduationCap}
        />
        <MetricCard
          title="Calendar entries"
          value={String(calendar.length)}
          description="Permanent attendance dates available"
          icon={CalendarDays}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          title="Monthly Trend"
          description="Attendance performance across recorded months"
          className="lg:col-span-2"
        >
          <ChartContainer
            config={trendConfig}
            className="dashboard-chart h-[280px] w-full"
          >
            <BarChart
              data={monthlyTrend}
              margin={{ top: 8, right: 8, left: -12 }}
            >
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
        </DashboardCard>

        <DashboardCard
          title="Subject-wise Attendance"
          description="Your strongest and weakest subjects"
        >
          <div className="space-y-3">
            {subjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Subject breakdown will appear after attendance is recorded.
              </p>
            ) : (
              subjects.map((subject) => (
                <div
                  key={subject.subject_id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{subject.subject_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {subject.present}/{subject.total} present
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {subject.attendance_percentage}%
                    </p>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500"
                      style={{ width: `${subject.attendance_percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardCard
          title="Recent Sessions"
          description="Latest finalized attendance outcomes"
        >
          <div className="space-y-3">
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Recent sessions will appear here once you join attendance.
              </p>
            ) : (
              recent.map((session) => (
                <div
                  key={session.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{session.class_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {session.subject_name} · {session.date}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {session.attendance_rate === 100 ? "Present" : "Absent"}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {session.start_time} - {session.end_time}
                  </p>
                </div>
              ))
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Attendance Calendar"
          description="Permanent day-by-day attendance history"
        >
          <div className="space-y-2">
            {calendar.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Calendar history will populate after your first recorded
                session.
              </p>
            ) : (
              calendar.slice(0, 16).map((entry) => (
                <div
                  key={`${entry.date}-${entry.class_name}-${entry.subject_name}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{entry.date}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.class_name} · {entry.subject_name}
                    </p>
                  </div>
                  <span
                    className={
                      entry.status === "PRESENT"
                        ? "text-emerald-400"
                        : entry.status === "LATE"
                          ? "text-amber-400"
                          : "text-rose-400"
                    }
                  >
                    {entry.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </DashboardCard>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2">
          <Icon className="size-4 text-violet-300" />
        </div>
      </div>
    </div>
  );
}
