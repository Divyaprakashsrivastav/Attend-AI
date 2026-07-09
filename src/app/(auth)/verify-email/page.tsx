import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { VerifyEmailContent } from "@/components/auth/verify-email-content";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Verify Email",
  description: "Verify your email address to activate your AttendAI account.",
});

export default function VerifyEmailPage() {
  return (
    <AuthSplitLayout
      title="Verify your email"
      subtitle="One more step to activate your account"
    >
      <VerifyEmailContent />
    </AuthSplitLayout>
  );
}
