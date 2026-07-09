import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { VerifyOtpForm } from "@/components/auth/verify-otp-form";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Verify Code",
  description: "Enter the verification code sent to your device.",
});

export default function VerifyOtpPage() {
  return (
    <AuthSplitLayout
      title="Enter verification code"
      subtitle="We sent a 6-digit code to your email"
    >
      <VerifyOtpForm />
    </AuthSplitLayout>
  );
}
