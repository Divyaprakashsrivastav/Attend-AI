import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { configureApiAuth } from "@/lib/api/client";
import {
  clearAuthCookies,
  getAccessTokenFromCookie,
  setAuthCookies,
} from "@/lib/auth/session";
import type { AuthTokens, AuthUser } from "@/types/auth";

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  setSession: (user: AuthUser, tokens: AuthTokens) => void;
  setTokens: (tokens: AuthTokens | null) => void;
  clearSession: () => void;
  setHydrated: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isHydrated: false,
      setSession: (user, tokens) => {
        setAuthCookies(tokens.access_token);
        set({
          user,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        });
      },
      setTokens: (tokens) => {
        if (!tokens) {
          clearAuthCookies();
          set({ accessToken: null, refreshToken: null });
          return;
        }
        setAuthCookies(tokens.access_token);
        set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        });
      },
      clearSession: () => {
        clearAuthCookies();
        set({ user: null, accessToken: null, refreshToken: null });
      },
      setHydrated: (value) => set({ isHydrated: value }),
    }),
    {
      name: "attendai-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        const cookieToken = getAccessTokenFromCookie();
        if (cookieToken && !state?.accessToken) {
          useAuthStore.setState({ accessToken: cookieToken });
        }
        state?.setHydrated(true);
      },
    },
  ),
);

configureApiAuth(
  () => ({
    accessToken: useAuthStore.getState().accessToken,
    refreshToken: useAuthStore.getState().refreshToken,
  }),
  (tokens) => useAuthStore.getState().setTokens(tokens),
);
