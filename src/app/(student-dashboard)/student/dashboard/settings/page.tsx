import type { Metadata } from "next";

import { StudentSettingsPanel } from "@/components/dashboard/student/student-settings-panel";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Settings",
  description: "Manage your student account settings.",
  noIndex: true,
});

export default function StudentSettingsPage() {
  return (
    <div className="relative z-10 p-4 md:p-6">
      <div className="mb-6">
        <h1 className="dashboard-heading text-2xl">Settings</h1>
        <p className="dashboard-subheading mt-1">
          Update your contact details and academic information.
        </p>
      </div>
      <StudentSettingsPanel />
    </div>
  );
}
