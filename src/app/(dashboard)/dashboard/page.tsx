import type { Metadata } from "next";

import { TeacherDashboard } from "@/components/dashboard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Teacher Dashboard",
  description:
    "Premium teacher dashboard with attendance stats, charts, heatmaps, and quick actions.",
  noIndex: true,
});

export default function DashboardOverviewPage() {
  return <TeacherDashboard />;
}
