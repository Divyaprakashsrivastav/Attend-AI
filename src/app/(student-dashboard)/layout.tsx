import type { Metadata } from "next";

import { StudentShell } from "@/components/dashboard/student";
import { AuthGuard } from "@/components/auth/auth-guard";
import { StudentOnboardingGuard } from "@/components/auth/student-onboarding-guard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Student Portal",
  description:
    "AttendAI student dashboard — track attendance, assignments, and profile.",
  noIndex: true,
});

export default function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["student", "admin"]}>
      <StudentOnboardingGuard mode="require-complete">
        <StudentShell>{children}</StudentShell>
      </StudentOnboardingGuard>
    </AuthGuard>
  );
}
