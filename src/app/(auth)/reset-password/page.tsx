import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { constructMetadata } from "@/lib/metadata";
import { Suspense } from "react";

export const metadata: Metadata = constructMetadata({
  title: "Reset Password",
  description: "Set a new password for your AttendAI account.",
});

export default function ResetPasswordPage() {
  return (
    <AuthSplitLayout
      title="Reset your password"
      subtitle="Choose a strong password you haven't used before"
    >
      <Suspense
        fallback={
          <div className="p-8 text-center text-muted-foreground">
            Loading...
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
