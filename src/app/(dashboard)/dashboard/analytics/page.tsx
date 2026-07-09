import type { Metadata } from "next";

import { AnalyticsDashboardPage } from "@/components/analytics";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Analytics",
  description:
    "Institutional attendance analytics — trends, heatmaps, proxy stats, and AI verification.",
  noIndex: true,
});

export default function AnalyticsPage() {
  return <AnalyticsDashboardPage />;
}
