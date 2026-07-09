import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bluetooth,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Radio,
  Settings,
  Users,
} from "lucide-react";

export const DASHBOARD_ROUTES = {
  overview: "/dashboard",
  students: "/dashboard/students",
  classes: "/dashboard/classes",
  attendance: "/dashboard/attendance",
  teacherAttendanceSession: "/teacher/attendance/session",
  bluetoothSessions: "/dashboard/bluetooth-sessions",
  assignments: "/dashboard/assignments",
  proxyAlerts: "/dashboard/proxy-alerts",
  analytics: "/dashboard/analytics",
  reports: "/dashboard/reports",
  settings: "/dashboard/settings",
} as const;

export type DashboardRouteKey = keyof typeof DASHBOARD_ROUTES;

export const DASHBOARD_NAV_ITEMS = [
  {
    id: "overview",
    label: "Teacher Dashboard",
    href: DASHBOARD_ROUTES.overview,
    icon: LayoutDashboard,
  },
  {
    id: "students",
    label: "Students",
    href: DASHBOARD_ROUTES.students,
    icon: Users,
  },
  {
    id: "classes",
    label: "Classes",
    href: DASHBOARD_ROUTES.classes,
    icon: BookOpen,
  },
  {
    id: "attendance",
    label: "Attendance",
    href: DASHBOARD_ROUTES.teacherAttendanceSession,
    icon: ClipboardList,
  },
  {
    id: "bluetooth-sessions",
    label: "Bluetooth Sessions",
    href: DASHBOARD_ROUTES.bluetoothSessions,
    icon: Bluetooth,
  },
  {
    id: "assignments",
    label: "Assignments",
    href: DASHBOARD_ROUTES.assignments,
    icon: FileText,
  },
  {
    id: "proxy-alerts",
    label: "Proxy Alerts",
    href: DASHBOARD_ROUTES.proxyAlerts,
    icon: AlertTriangle,
  },
  {
    id: "analytics",
    label: "Analytics",
    href: DASHBOARD_ROUTES.analytics,
    icon: BarChart3,
  },
  {
    id: "reports",
    label: "Attendance History",
    href: DASHBOARD_ROUTES.reports,
    icon: Radio,
  },
  {
    id: "settings",
    label: "Settings",
    href: DASHBOARD_ROUTES.settings,
    icon: Settings,
  },
] as const;
