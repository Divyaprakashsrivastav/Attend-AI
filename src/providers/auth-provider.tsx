"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AUTH_ROUTES } from "@/constants/auth";
import { authApi } from "@/lib/api/client";
import { getPostAuthPathForUser } from "@/lib/auth/redirects";
import { useAuthStore } from "@/stores/auth-store";
import type { AuthUser, UserRole } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: string;
    institution_name: string;
    roll_number?: string;
    employee_id?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<string | null>;
  resetPassword: (token: string, password: string) => Promise<void>;
  redirectForUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  const redirectForUser = useCallback(
    (authUser: AuthUser) => {
      router.replace(getPostAuthPathForUser(authUser));
    },
    [router],
  );

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: authApi.me,
    enabled: isHydrated && !!accessToken,
    retry: false,
    staleTime: 30_000,
  });

  const restoringSession =
    isHydrated && Boolean(accessToken) && meQuery.isLoading && !meQuery.isError;

  useEffect(() => {
    if (meQuery.data) {
      useAuthStore.setState({ user: meQuery.data });
    }
    if (meQuery.isError) {
      clearSession();
      queryClient.removeQueries({ queryKey: ["auth"] });
      router.replace(AUTH_ROUTES.login);
    }
  }, [meQuery.data, meQuery.isError, clearSession, queryClient, router]);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (data) => {
      setSession(data.user, data);
      queryClient.setQueryData(["auth", "me"], data.user);
      toast.success(`Welcome back, ${data.user.first_name}!`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Login failed. Please try again.");
    },
  });

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setSession(data.user, data);
      queryClient.setQueryData(["auth", "me"], data.user);
      toast.success("Account created successfully!");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Registration failed. Please try again.");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout(refreshToken);
      } finally {
        clearSession();
        queryClient.removeQueries({ queryKey: ["auth"] });
      }
    },
    onSuccess: () => {
      toast.success("Signed out");
      router.replace(AUTH_ROUTES.login);
    },
  });

  const forgotMutation = useMutation({
    mutationFn: (email: string) => authApi.forgotPassword(email),
  });

  const resetMutation = useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authApi.resetPassword(token, password),
    onSuccess: () => toast.success("Password updated. You can sign in now."),
  });

  const { mutateAsync: loginAsync, isPending: isLoginPending } = loginMutation;
  const { mutateAsync: registerAsync, isPending: isRegisterPending } =
    registerMutation;
  const { mutateAsync: logoutAsync } = logoutMutation;
  const { mutateAsync: forgotAsync } = forgotMutation;
  const { mutateAsync: resetAsync } = resetMutation;

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await loginAsync({ email, password });
      return data.user;
    },
    [loginAsync],
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      first_name: string;
      last_name: string;
      role: string;
      institution_name: string;
      roll_number?: string;
      employee_id?: string;
    }) => {
      const data = await registerAsync(payload);
      return data.user;
    },
    [registerAsync],
  );

  const logout = useCallback(async () => {
    await logoutAsync();
  }, [logoutAsync]);

  const forgotPassword = useCallback(
    async (email: string) => {
      const result = await forgotAsync(email);
      return result.reset_url ?? null;
    },
    [forgotAsync],
  );

  const resetPassword = useCallback(
    async (token: string, password: string) => {
      await resetAsync({ token, password });
    },
    [resetAsync],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user && !!accessToken,
      isLoading:
        !isHydrated || isLoginPending || isRegisterPending || restoringSession,
      isHydrated,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      redirectForUser,
    }),
    [
      user,
      accessToken,
      isHydrated,
      isLoginPending,
      isRegisterPending,
      restoringSession,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      redirectForUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export function useUserRole(): UserRole | null {
  return useAuth().user?.primary_role ?? null;
}
