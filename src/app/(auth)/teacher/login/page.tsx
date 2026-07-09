import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { LoginForm } from "@/components/auth/login-form";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Teacher Sign In",
  description: "Sign in to AttendAI as a teacher.",
});

export default function TeacherLoginPage() {
  return (
    <AuthSplitLayout
      title="Teacher sign in"
      subtitle="Manage sessions and track classroom attendance"
    >
      <LoginForm role="teacher" />
    </AuthSplitLayout>
  );
}
