import type { Metadata } from "next";

import { AttendanceSessionEnginePage } from "@/components/attendance-session-engine/attendance-session-engine-page";
import { AuthGuard } from "@/components/auth/auth-guard";
import { DashboardShell } from "@/components/dashboard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Attendance Sessions",
  description: "Create and manage live attendance sessions.",
  noIndex: true,
});

export default function TeacherAttendanceSessionPage() {
  return (
    <AuthGuard allowedRoles={["teacher", "admin"]}>
      <DashboardShell>
        <AttendanceSessionEnginePage />
      </DashboardShell>
    </AuthGuard>
  );
}
