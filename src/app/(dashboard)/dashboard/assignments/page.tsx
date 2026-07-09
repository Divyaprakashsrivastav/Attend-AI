import type { Metadata } from "next";

import { AssignmentsManagementPage } from "@/components/assignments/assignments-management-page";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Assignments",
  description: "Manage assignments and similarity detection.",
  noIndex: true,
});

export default function AssignmentsPage() {
  return (
    <div className="relative z-10 p-4 md:p-6">
      <div className="mb-6 md:hidden">
        <h1 className="dashboard-heading text-2xl">Assignments</h1>
      </div>
      <AssignmentsManagementPage />
    </div>
  );
}
