import type { Metadata } from "next";

import { DashboardCard, RecentActivity } from "@/components/dashboard";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Proxy Alerts",
  description: "Review flagged proxy attendance attempts.",
  noIndex: true,
});

export default function ProxyAlertsPage() {
  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="md:hidden">
        <h1 className="dashboard-heading text-2xl">Proxy Alerts</h1>
        <p className="dashboard-subheading">3 active alerts</p>
      </div>
      <DashboardCard
        title="Flagged Attempts"
        description="Proxy attendance attempts detected by AI verification"
        delay={0.1}
      >
        <RecentActivity />
      </DashboardCard>
    </div>
  );
}
