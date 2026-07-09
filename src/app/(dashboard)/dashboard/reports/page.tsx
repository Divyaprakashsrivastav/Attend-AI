import type { Metadata } from "next";

import { AttendanceHistoryPage } from "@/components/attendance-history";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Attendance History",
  description:
    "Browse attendance records, filter by status, and export PDF or CSV reports.",
  noIndex: true,
});

export default function ReportsPage() {
  return <AttendanceHistoryPage />;
}
