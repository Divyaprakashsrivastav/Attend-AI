"use client";

import { motion } from "framer-motion";
import Link from "next/link";

import { AttendanceChart } from "@/components/dashboard/attendance-chart";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { StudentsTable } from "@/components/dashboard/students-table";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { Button } from "@/components/ui/button";
import { DASHBOARD_ROUTES } from "@/constants/dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";

export function OverviewContent() {
  const { profile, isLoading } = useUserProfile();

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="md:hidden"
      >
        <h1 className="dashboard-heading text-2xl">Overview</h1>
        {isLoading || !profile ? (
          <UserProfileSkeleton compact />
        ) : (
          <p className="dashboard-subheading">
            Welcome back, {profile.fullName}
          </p>
        )}
      </motion.div>

      <DataEmptyState
        title="No overview metrics yet"
        description="Institution-wide stats will appear here once classes and attendance sessions are configured."
        className="min-h-[6rem]"
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Attendance Overview"
          description="Weekly attendance rate across all classes"
          className="xl:col-span-2"
          delay={0.2}
        >
          <AttendanceChart />
        </DashboardCard>

        <DashboardCard
          title="Recent Activity"
          description="Latest events across your institution"
          delay={0.25}
        >
          <RecentActivity />
        </DashboardCard>
      </div>

      <DashboardCard
        title="Students"
        description="Real-time attendance and status tracking"
        delay={0.3}
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href={DASHBOARD_ROUTES.students}>View all</Link>
          </Button>
        }
      >
        <StudentsTable />
      </DashboardCard>
    </div>
  );
}
