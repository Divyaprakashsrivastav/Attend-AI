import type { Metadata } from "next";

import { ClassStudentEnrollmentPage } from "@/components/classes/class-student-enrollment-page";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Class Students",
  description: "Assign and remove students from a class roster.",
  noIndex: true,
});

export default async function TeacherClassStudentsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  return <ClassStudentEnrollmentPage classId={classId} />;
}
