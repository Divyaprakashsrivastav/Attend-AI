export const ROUTES = {
  home: "/",
  designSystem: "/design-system",
  login: "/login",
  studentLogin: "/student/login",
  teacherLogin: "/teacher/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  verifyOtp: "/verify-otp",
  dashboard: "/dashboard",
  teacherAttendanceSession: "/teacher/attendance/session",
  studentDashboard: "/student/dashboard",
  studentOnboarding: "/student/onboarding",
  adminDashboard: "/admin/dashboard",
} as const;

export type RouteKey = keyof typeof ROUTES;

export type RoutePath = (typeof ROUTES)[RouteKey];
