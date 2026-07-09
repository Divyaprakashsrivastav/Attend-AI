"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import { studentNeedsOnboarding } from "@/lib/auth/redirects";
import { useAuth } from "@/providers/auth-provider";

interface StudentOnboardingGuardProps {
  children: ReactNode;
  mode: "require-incomplete" | "require-complete";
}

export function StudentOnboardingGuard({
  children,
  mode,
}: StudentOnboardingGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, isHydrated } = useAuth();

  const needsOnboarding = user ? studentNeedsOnboarding(user) : false;

  useEffect(() => {
    if (!isHydrated || isLoading || !user) return;

    if (mode === "require-incomplete" && !needsOnboarding) {
      router.replace(ROUTES.studentDashboard);
      return;
    }

    if (mode === "require-complete" && needsOnboarding) {
      router.replace(ROUTES.studentOnboarding);
    }
  }, [isHydrated, isLoading, mode, needsOnboarding, router, user, pathname]);

  if (!isHydrated || isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
      </div>
    );
  }

  if (mode === "require-incomplete" && !needsOnboarding) {
    return null;
  }

  if (mode === "require-complete" && needsOnboarding) {
    return null;
  }

  return <>{children}</>;
}
