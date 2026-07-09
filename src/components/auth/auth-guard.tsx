"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { AUTH_ROUTES } from "@/constants/auth";
import { getAccessTokenFromCookie } from "@/lib/auth/session";
import { useAuth } from "@/providers/auth-provider";
import { useAuthStore } from "@/stores/auth-store";

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles?: Array<"admin" | "teacher" | "student">;
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const { isAuthenticated, isHydrated, isLoading, user } = useAuth();

  const hasCredential =
    Boolean(accessToken) || Boolean(getAccessTokenFromCookie());

  useEffect(() => {
    if (!isHydrated || isLoading) return;

    if (!isAuthenticated && !hasCredential) {
      router.replace(AUTH_ROUTES.login);
      return;
    }

    if (
      isAuthenticated &&
      allowedRoles &&
      user &&
      !allowedRoles.some((r) => user.roles.includes(r))
    ) {
      router.replace(AUTH_ROUTES.login);
    }
  }, [
    allowedRoles,
    hasCredential,
    isAuthenticated,
    isHydrated,
    isLoading,
    router,
    user,
  ]);

  if (!isHydrated || isLoading || (!isAuthenticated && hasCredential)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
