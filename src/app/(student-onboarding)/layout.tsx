import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { StudentOnboardingGuard } from "@/components/auth/student-onboarding-guard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Student Onboarding",
  description: "Complete your AttendAI student profile setup.",
  noIndex: true,
});

export default function StudentOnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["student", "admin"]}>
      <StudentOnboardingGuard mode="require-incomplete">
        {children}
      </StudentOnboardingGuard>
    </AuthGuard>
  );
}
