import type { Metadata } from "next";

import { StudentDashboard } from "@/components/dashboard/student";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Student Dashboard",
  description:
    "Track your attendance, assignments, Bluetooth check-ins, and class notifications.",
  noIndex: true,
});

export default function StudentDashboardPage() {
  return <StudentDashboard />;
}
