export const AUTH_ROUTES = {
  login: "/login",
  studentLogin: "/student/login",
  teacherLogin: "/teacher/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  verifyOtp: "/verify-otp",
} as const;

export const AUTH_ROLES = {
  student: {
    label: "Student",
    description: "Check in to classes and view your attendance",
    loginPath: AUTH_ROUTES.studentLogin,
  },
  teacher: {
    label: "Teacher",
    description: "Start sessions and manage classroom attendance",
    loginPath: AUTH_ROUTES.teacherLogin,
  },
} as const;

/** Demo credentials for local development (seeded in backend) */
export const DEMO_CREDENTIALS = {
  email: "demo@attendai.com",
  password: "Demo1234!",
  studentEmail: "student@attendai.com",
  adminEmail: "admin@attendai.com",
} as const;
