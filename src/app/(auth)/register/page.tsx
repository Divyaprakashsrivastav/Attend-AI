import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { RegisterForm } from "@/components/auth/register-form";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Create Account",
  description: "Create your AttendAI account.",
});

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      title="Create your account"
      subtitle="Join thousands of institutions using AttendAI"
    >
      <RegisterForm />
    </AuthSplitLayout>
  );
}
