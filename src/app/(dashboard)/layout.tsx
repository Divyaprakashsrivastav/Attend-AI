import type { Metadata } from "next";

import { DashboardShell } from "@/components/dashboard";
import { AuthGuard } from "@/components/auth/auth-guard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Dashboard",
  description:
    "AttendAI dashboard — manage attendance, students, and analytics.",
  noIndex: true,
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["admin", "teacher"]}>
      <DashboardShell>{children}</DashboardShell>
    </AuthGuard>
  );
}
