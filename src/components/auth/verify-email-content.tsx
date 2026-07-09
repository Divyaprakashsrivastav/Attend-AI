"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";

import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/constants/auth";

export function VerifyEmailContent() {
  const router = useRouter();

  return (
    <AuthGlassCard>
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-violet-500/10">
          <Mail className="size-8 text-violet-400" />
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Account ready</h3>
          <p className="text-sm text-muted-foreground">
            New accounts are verified automatically during registration. Sign in
            to continue.
          </p>
        </div>

        <div className="space-y-3">
          <Button
            className="h-11 w-full bg-white text-black hover:bg-white/90"
            onClick={() => router.push(AUTH_ROUTES.login)}
          >
            Go to login
          </Button>
        </div>

        <Link
          href={AUTH_ROUTES.login}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Back to login
        </Link>
      </div>
    </AuthGlassCard>
  );
}
