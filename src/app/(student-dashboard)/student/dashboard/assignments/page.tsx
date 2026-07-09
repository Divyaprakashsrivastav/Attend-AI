import type { Metadata } from "next";

import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { StudentAssignmentsList } from "@/components/dashboard/student/student-assignments-list";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Assignments",
  description: "Track your assignments and submission status.",
  noIndex: true,
});

export default function StudentAssignmentsPage() {
  return (
    <div className="relative z-10 p-4 md:p-6">
      <div className="mb-6 md:hidden">
        <h1 className="dashboard-heading text-2xl">Assignments</h1>
        <p className="dashboard-subheading">Pending and submitted coursework</p>
      </div>
      <DashboardCard
        title="Your Assignments"
        description="Track progress and due dates"
        delay={0.1}
      >
        <StudentAssignmentsList />
      </DashboardCard>
    </div>
  );
}
