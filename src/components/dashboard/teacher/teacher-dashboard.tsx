"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";

import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { AttendanceHeatmap } from "@/components/dashboard/teacher/attendance-heatmap";
import { MonthlyAttendanceChart } from "@/components/dashboard/teacher/monthly-attendance-chart";
import { QuickActions } from "@/components/dashboard/teacher/quick-actions";
import { RecentAttendance } from "@/components/dashboard/teacher/recent-attendance";
import { TeacherNotifications } from "@/components/dashboard/teacher/teacher-notifications";
import { TeacherStatCards } from "@/components/dashboard/teacher/teacher-stat-cards";
import { WeeklyAttendanceChart } from "@/components/dashboard/teacher/weekly-attendance-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DASHBOARD_ROUTES } from "@/constants/dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";

export function TeacherDashboard() {
  const { profile, isLoading } = useUserProfile();

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-violet-500/30 bg-violet-500/10 text-violet-300"
            >
              <Sparkles className="mr-1 size-3" />
              Teacher Dashboard
            </Badge>
            {profile?.institutionName ? (
              <Badge variant="outline" className="border-white/10">
                <CalendarDays className="mr-1 size-3" />
                {profile.institutionName}
              </Badge>
            ) : null}
          </div>
          {isLoading || !profile ? (
            <UserProfileSkeleton />
          ) : (
            <>
              <h1 className="dashboard-heading text-2xl md:text-3xl">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
                  {profile.fullName}
                </span>
              </h1>
              <p className="dashboard-subheading mt-1">
                {[profile.title, profile.employeeId, profile.institutionName]
                  .filter(Boolean)
                  .join(" · ") || profile.email}
              </p>
            </>
          )}
        </div>
        <Button
          size="sm"
          className="shrink-0 bg-white text-black hover:bg-white/90"
          asChild
        >
          <Link href={DASHBOARD_ROUTES.bluetoothSessions}>
            Bluetooth Control Panel
          </Link>
        </Button>
      </motion.div>

      <TeacherStatCards />

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardCard
          title="Weekly Attendance"
          description="Daily attendance rate this week"
          delay={0.2}
        >
          <WeeklyAttendanceChart />
        </DashboardCard>

        <DashboardCard
          title="Monthly Attendance"
          description="Attendance trends over the academic year"
          delay={0.25}
        >
          <MonthlyAttendanceChart />
        </DashboardCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Attendance Heatmap"
          description="12-week attendance intensity overview"
          className="xl:col-span-1"
          delay={0.3}
        >
          <AttendanceHeatmap />
        </DashboardCard>

        <DashboardCard
          title="Recent Attendance"
          description="Latest student check-ins across sessions"
          className="xl:col-span-2"
          delay={0.32}
        >
          <RecentAttendance />
        </DashboardCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Recent Notifications"
          description="Alerts and updates from your classes"
          className="xl:col-span-1"
          delay={0.35}
        >
          <TeacherNotifications />
        </DashboardCard>

        <DashboardCard
          title="Quick Actions"
          description="Common tasks and shortcuts"
          className="xl:col-span-2"
          delay={0.38}
        >
          <QuickActions />
        </DashboardCard>
      </div>
    </div>
  );
}
