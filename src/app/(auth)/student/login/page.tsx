import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { LoginForm } from "@/components/auth/login-form";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Student Sign In",
  description: "Sign in to AttendAI as a student.",
});

export default function StudentLoginPage() {
  return (
    <AuthSplitLayout
      title="Student sign in"
      subtitle="Access your attendance and class schedule"
    >
      <LoginForm role="student" />
    </AuthSplitLayout>
  );
}
