export type SettingsSectionId =
  | "institution"
  | "teacher"
  | "bluetooth"
  | "ai"
  | "notifications"
  | "theme"
  | "security"
  | "devices";

export interface InstitutionProfile {
  name: string;
  code: string;
  type: string;
  address: string;
  city: string;
  country: string;
  timezone: string;
  academicYear: string;
  contactEmail: string;
  contactPhone: string;
}

export interface TeacherProfile {
  name: string;
  email: string;
  employeeId: string;
  department: string;
  title: string;
  phone: string;
  office: string;
  bio: string;
}

export interface BluetoothSettings {
  beaconEnabled: boolean;
  autoStartSessions: boolean;
  proximityRadius: number;
  rssiThreshold: number;
  scanInterval: number;
  allowBackgroundScan: boolean;
  sessionTimeout: number;
}

export interface AiSettings {
  faceVerificationEnabled: boolean;
  livenessDetection: boolean;
  confidenceThreshold: number;
  autoFlagProxy: boolean;
  modelVersion: string;
  retainSnapshots: boolean;
  snapshotRetentionDays: number;
}

export interface NotificationSettings {
  emailDigest: boolean;
  proxyAlerts: boolean;
  sessionReminders: boolean;
  lowAttendanceAlerts: boolean;
  weeklyReports: boolean;
  pushNotifications: boolean;
  soundEnabled: boolean;
}

export interface SecuritySettings {
  twoFactorEnabled: boolean;
  sessionTimeoutMinutes: number;
  requirePasswordForExport: boolean;
  loginAlerts: boolean;
}

export interface RegisteredDevice {
  id: string;
  name: string;
  type: "phone" | "tablet" | "laptop" | "beacon";
  platform: string;
  lastActive: string;
  location: string;
  trusted: boolean;
  current: boolean;
}

export interface SettingsState {
  institution: InstitutionProfile;
  teacher: TeacherProfile;
  bluetooth: BluetoothSettings;
  ai: AiSettings;
  notifications: NotificationSettings;
  security: SecuritySettings;
  devices: RegisteredDevice[];
}
