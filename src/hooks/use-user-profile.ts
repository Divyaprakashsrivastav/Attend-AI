"use client";

import { useMemo } from "react";

import {
  toUserProfileView,
  type UserProfileView,
} from "@/lib/auth/user-display";
import { useAuth } from "@/providers/auth-provider";

export function useUserProfile(): {
  profile: UserProfileView | null;
  isLoading: boolean;
  isAuthenticated: boolean;
} {
  const { user, isLoading, isAuthenticated } = useAuth();

  const profile = useMemo(
    () => (user ? toUserProfileView(user) : null),
    [user],
  );

  return { profile, isLoading, isAuthenticated };
}
