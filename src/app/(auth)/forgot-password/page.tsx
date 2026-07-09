import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Forgot Password",
  description: "Reset your AttendAI password.",
});

export default function ForgotPasswordPage() {
  return (
    <AuthSplitLayout
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a reset link"
    >
      <ForgotPasswordForm />
    </AuthSplitLayout>
  );
}
