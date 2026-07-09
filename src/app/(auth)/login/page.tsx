import type { Metadata } from "next";

import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { RoleSelector } from "@/components/auth/role-selector";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Sign In",
  description: "Sign in to AttendAI — choose your role to continue.",
});

export default function LoginPage() {
  return (
    <AuthSplitLayout
      title="Welcome back"
      subtitle="Choose how you'd like to sign in"
    >
      <RoleSelector />
    </AuthSplitLayout>
  );
}
