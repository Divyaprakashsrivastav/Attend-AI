import type { Metadata } from "next";

import { StudentFaceRegistrationPage } from "@/components/dashboard/student/student-face-registration-page";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Face Registration",
  description:
    "Register your face for future attendance verification in AttendAI.",
  noIndex: true,
});

export default function StudentFaceRegistrationRoute() {
  return <StudentFaceRegistrationPage />;
}
