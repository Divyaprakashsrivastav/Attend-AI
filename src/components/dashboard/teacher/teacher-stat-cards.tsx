"use client";

import { BookOpen, GraduationCap, Users } from "lucide-react";

import { DashboardStatCard } from "@/components/dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "@/hooks/use-classes";

export function TeacherStatCards() {
  const classesQuery = useClasses();
  const classes = classesQuery.data ?? [];

  if (classesQuery.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  const activeClasses = classes.filter(
    (item) => item.status === "active",
  ).length;
  const enrolledStudents = classes.reduce(
    (sum, item) => sum + item.studentIds.length,
    0,
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <DashboardStatCard
        label="Total classes"
        value={classes.length}
        icon={BookOpen}
        description="Classes you manage"
      />
      <DashboardStatCard
        label="Active classes"
        value={activeClasses}
        icon={GraduationCap}
        description="Currently available"
      />
      <DashboardStatCard
        label="Assigned students"
        value={enrolledStudents}
        icon={Users}
        description="Across all classes"
      />
    </div>
  );
}
