import type { Metadata } from "next";

import { StudentAttendanceReportPage } from "@/components/dashboard/student/student-attendance-report-page";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Attendance",
  description: "View your full attendance history and weekly trends.",
  noIndex: true,
});

export default function StudentAttendancePage() {
  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="md:hidden">
        <h1 className="dashboard-heading text-2xl">Attendance</h1>
        <p className="dashboard-subheading">
          Your permanent attendance records and trends
        </p>
      </div>
      <StudentAttendanceReportPage />
    </div>
  );
}
