import type { Metadata } from "next";

import { ClassManagement } from "@/components/classes";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Classes",
  description:
    "Create and manage classes, schedules, and classroom assignments.",
  noIndex: true,
});

export default function ClassesPage() {
  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div>
        <h1 className="dashboard-heading text-2xl md:text-3xl">Classes</h1>
        <p className="dashboard-subheading mt-1">
          Organize courses, assign students, and manage weekly schedules
        </p>
      </div>
      <ClassManagement />
    </div>
  );
}
