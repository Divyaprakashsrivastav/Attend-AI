"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { AUTH_ROUTES } from "@/constants/auth";
import { useAuth } from "@/providers/auth-provider";

export function VerifyOtpForm() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      router.replace("/dashboard");
      return;
    }
    router.replace(AUTH_ROUTES.login);
  }, [isAuthenticated, isLoading, router]);

  return (
    <AuthGlassCard>
      <div className="space-y-4 text-center text-sm text-muted-foreground">
        <p>Email verification is completed when your account is created.</p>
        <Link
          href={AUTH_ROUTES.login}
          className="text-foreground hover:underline"
        >
          Continue to login
        </Link>
      </div>
    </AuthGlassCard>
  );
}
