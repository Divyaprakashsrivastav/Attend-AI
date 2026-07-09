import { NextResponse, type NextRequest } from "next/server";

import {
  getDashboardPathForRole,
  isPublicAuthPath,
  pathRequiresRole,
  userHasRoleAccess,
} from "@/lib/auth/redirects";
import type { UserRole } from "@/types/auth";

import { AUTH_ROUTES } from "@/constants/auth";

const ACCESS_COOKIE = "attendai-access-token";
const AUTH_FLAG_COOKIE = "attendai-authenticated";

function decodeJwtPayload(
  token: string,
): { roles?: string[]; exp?: number } | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = Buffer.from(payload, "base64url").toString("utf8");
    return JSON.parse(json) as { roles?: string[]; exp?: number };
  } catch {
    return null;
  }
}

function getRolesFromRequest(request: NextRequest): UserRole[] {
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return [];
  const payload = decodeJwtPayload(decodeURIComponent(token));
  if (!payload?.roles) return [];
  if (payload.exp && payload.exp * 1000 < Date.now()) return [];
  return payload.roles.filter((r): r is UserRole =>
    ["admin", "teacher", "student"].includes(r),
  );
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(AUTH_FLAG_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  const roles = getRolesFromRequest(request);
  const hasValidSession = Boolean(token) && roles.length > 0;

  if (isPublicAuthPath(pathname)) {
    if (hasValidSession) {
      // Only skip login when JWT roles are present — avoids redirect loops with
      // a stale cookie while the client is still restoring localStorage session.
      const primary = roles.includes("admin")
        ? "admin"
        : roles.includes("teacher")
          ? "teacher"
          : "student";
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(primary), request.url),
      );
    }
    if (token && !hasValidSession) {
      return clearAuthCookies(NextResponse.next());
    }
    return NextResponse.next();
  }

  const requiredRole = pathRequiresRole(pathname);
  if (!requiredRole) {
    return NextResponse.next();
  }

  if (!hasValidSession) {
    const loginUrl = new URL(AUTH_ROUTES.login, request.url);
    loginUrl.searchParams.set("next", pathname);
    return clearAuthCookies(NextResponse.redirect(loginUrl));
  }

  if (!userHasRoleAccess(roles, requiredRole)) {
    const fallback = roles[0] ?? "student";
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(fallback), request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/teacher/:path*",
    "/student/dashboard/:path*",
    "/student/onboarding",
    "/student/onboarding/:path*",
    "/admin/:path*",
    "/login",
    "/student/login",
    "/teacher/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
