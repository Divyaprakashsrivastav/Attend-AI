import type { SettingsState } from "@/types/settings";

export const INSTITUTION_TYPES = [
  "University",
  "College",
  "School",
  "Training Center",
] as const;

export const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Kolkata",
  "Asia/Singapore",
] as const;

export const AI_MODEL_VERSIONS = ["v2.4.1", "v2.3.0", "v2.2.5"] as const;

export const EMPTY_SETTINGS: SettingsState = {
  institution: {
    name: "",
    code: "",
    type: "University",
    address: "",
    city: "",
    country: "",
    timezone: "UTC",
    academicYear: "",
    contactEmail: "",
    contactPhone: "",
  },
  teacher: {
    name: "",
    email: "",
    employeeId: "",
    department: "",
    title: "",
    phone: "",
    office: "",
    bio: "",
  },
  bluetooth: {
    beaconEnabled: true,
    autoStartSessions: false,
    proximityRadius: 15,
    rssiThreshold: -70,
    scanInterval: 3,
    allowBackgroundScan: true,
    sessionTimeout: 90,
  },
  ai: {
    faceVerificationEnabled: true,
    livenessDetection: true,
    confidenceThreshold: 92,
    autoFlagProxy: true,
    modelVersion: "v2.4.1",
    retainSnapshots: true,
    snapshotRetentionDays: 30,
  },
  notifications: {
    emailDigest: true,
    proxyAlerts: true,
    sessionReminders: true,
    lowAttendanceAlerts: true,
    weeklyReports: true,
    pushNotifications: false,
    soundEnabled: true,
  },
  security: {
    twoFactorEnabled: false,
    sessionTimeoutMinutes: 60,
    requirePasswordForExport: true,
    loginAlerts: true,
  },
  devices: [],
};

export const SETTINGS_NAV_ITEMS = [
  { id: "institution", label: "Institution", description: "Campus profile" },
  { id: "teacher", label: "Teacher profile", description: "Your account" },
  { id: "bluetooth", label: "Bluetooth", description: "BLE & beacons" },
  { id: "ai", label: "AI", description: "Face verification" },
  {
    id: "notifications",
    label: "Notifications",
    description: "Alerts & email",
  },
  { id: "theme", label: "Theme", description: "Appearance" },
  { id: "security", label: "Security", description: "Auth & sessions" },
  { id: "devices", label: "Devices", description: "Trusted hardware" },
] as const;
