import type { Metadata } from "next";

import { StudentManagement } from "@/components/students";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Students",
  description: "Manage and monitor student attendance records.",
  noIndex: true,
});

export default function StudentsPage() {
  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div>
        <h1 className="dashboard-heading text-2xl md:text-3xl">Students</h1>
        <p className="dashboard-subheading mt-1">
          Manage enrollment, attendance, and device registration
        </p>
      </div>
      <StudentManagement />
    </div>
  );
}
