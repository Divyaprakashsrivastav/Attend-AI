import type { UserRole } from "@/types/auth";

import { AUTH_ROUTES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return ROUTES.adminDashboard;
    case "student":
      return ROUTES.studentDashboard;
    case "teacher":
    default:
      return ROUTES.dashboard;
  }
}

export function getPostAuthPathForUser(user: {
  primary_role: UserRole;
  onboarding_completed?: boolean;
}): string {
  if (user.primary_role === "student" && user.onboarding_completed === false) {
    return ROUTES.studentOnboarding;
  }
  return getDashboardPathForRole(user.primary_role);
}

export function studentNeedsOnboarding(user: {
  primary_role: UserRole;
  roles: UserRole[];
  onboarding_completed?: boolean;
}): boolean {
  if (!user.roles.includes("student") && user.primary_role !== "student") {
    return false;
  }
  return user.onboarding_completed === false;
}

export const PUBLIC_AUTH_PATHS = [
  AUTH_ROUTES.login,
  AUTH_ROUTES.studentLogin,
  AUTH_ROUTES.teacherLogin,
  AUTH_ROUTES.register,
  AUTH_ROUTES.forgotPassword,
  AUTH_ROUTES.resetPassword,
  AUTH_ROUTES.verifyEmail,
  AUTH_ROUTES.verifyOtp,
] as const;

export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function pathRequiresRole(pathname: string): UserRole | null {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/teacher")) return "teacher";
  if (pathname.startsWith("/student/onboarding")) return "student";
  if (pathname.startsWith("/student/dashboard")) return "student";
  if (pathname.startsWith("/dashboard")) return "teacher";
  return null;
}

export function userHasRoleAccess(
  userRoles: UserRole[],
  required: UserRole,
): boolean {
  if (userRoles.includes("admin")) return true;
  if (required === "teacher" && userRoles.includes("teacher")) return true;
  if (required === "student" && userRoles.includes("student")) return true;
  if (required === "admin" && userRoles.includes("admin")) return true;
  return false;
}
