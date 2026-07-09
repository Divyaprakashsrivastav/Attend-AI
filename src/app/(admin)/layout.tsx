import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Admin",
  description: "AttendAI administration dashboard.",
  noIndex: true,
});

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <div className="min-h-screen bg-background">{children}</div>
    </AuthGuard>
  );
}
