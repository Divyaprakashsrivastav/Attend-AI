"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { GraduationCap, Sparkles } from "lucide-react";

import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { AttendanceHistory } from "@/components/dashboard/student/attendance-history";
import { StudentOnboardingStatus } from "@/components/dashboard/student/student-onboarding-status";
import { StudentLiveAttendancePortal } from "@/components/dashboard/student/student-live-attendance-portal";
import { StudentNotifications } from "@/components/dashboard/student/student-notifications";
import { StudentProfileSummary } from "@/components/dashboard/student/student-profile-summary";
import { StudentStatCards } from "@/components/dashboard/student/student-stat-cards";
import { StudentWeeklyChart } from "@/components/dashboard/student/student-weekly-chart";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";

export function StudentDashboard() {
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
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
            >
              <Sparkles className="mr-1 size-3" />
              Student Dashboard
            </Badge>
            {profile?.institutionName ? (
              <Badge variant="outline" className="border-white/10">
                <GraduationCap className="mr-1 size-3" />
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
                <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  {profile.firstName}
                </span>
              </h1>
              <p className="dashboard-subheading mt-1">
                {[profile.institutionName, profile.rollNumber]
                  .filter(Boolean)
                  .join(" · ") || profile.email}
              </p>
            </>
          )}
        </div>
        <Button size="sm" variant="outline" className="shrink-0" asChild>
          <Link href={STUDENT_DASHBOARD_ROUTES.attendance}>
            View attendance
          </Link>
        </Button>
      </motion.div>

      <StudentLiveAttendancePortal />

      <StudentStatCards />

      <StudentOnboardingStatus />

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Attendance Trend"
          description="Your recent recorded attendance performance"
          className="xl:col-span-2"
          delay={0.2}
        >
          <StudentWeeklyChart />
        </DashboardCard>

        <DashboardCard
          title="Notifications"
          description="Updates from your classes"
          delay={0.22}
        >
          <StudentNotifications />
        </DashboardCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Attendance History"
          description="Your recent class attendance records"
          className="xl:col-span-2"
          delay={0.28}
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href={STUDENT_DASHBOARD_ROUTES.attendance}>View all</Link>
            </Button>
          }
        >
          <AttendanceHistory />
        </DashboardCard>

        <DashboardCard
          title="Profile"
          description="Your student information"
          delay={0.3}
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href={STUDENT_DASHBOARD_ROUTES.profile}>View</Link>
            </Button>
          }
        >
          <StudentProfileSummary />
        </DashboardCard>
      </div>
    </div>
  );
}
