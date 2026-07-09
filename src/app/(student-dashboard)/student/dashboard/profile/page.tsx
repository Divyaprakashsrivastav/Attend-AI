import type { Metadata } from "next";

import { StudentProfileCard } from "@/components/dashboard/student/student-profile-card";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Profile",
  description: "Your student profile and class attendance summary.",
  noIndex: true,
});

export default function StudentProfilePage() {
  return (
    <div className="relative z-10 p-4 md:p-6">
      <div className="mb-6 md:hidden">
        <h1 className="dashboard-heading text-2xl">Profile</h1>
        <p className="dashboard-subheading">
          Your account and academic information
        </p>
      </div>
      <StudentProfileCard />
    </div>
  );
}
