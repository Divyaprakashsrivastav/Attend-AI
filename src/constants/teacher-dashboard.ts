export const QUICK_ACTIONS = [
  {
    id: "start-session",
    label: "Start Session",
    description: "Begin BLE attendance",
    href: "/teacher/attendance/session",
    accent: "violet" as const,
  },
  {
    id: "export-report",
    label: "Export Report",
    description: "Download PDF summary",
    href: "/dashboard/reports",
    accent: "cyan" as const,
  },
  {
    id: "view-alerts",
    label: "View Alerts",
    description: "Review proxy flags",
    href: "/dashboard/proxy-alerts",
    accent: "red" as const,
  },
  {
    id: "manage-students",
    label: "Manage Students",
    description: "View roster",
    href: "/dashboard/students",
    accent: "emerald" as const,
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Deep insights",
    href: "/dashboard/analytics",
    accent: "amber" as const,
  },
  {
    id: "assignments",
    label: "Assignments",
    description: "Similarity check",
    href: "/dashboard/assignments",
    accent: "fuchsia" as const,
  },
] as const;

export const HEATMAP_DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
