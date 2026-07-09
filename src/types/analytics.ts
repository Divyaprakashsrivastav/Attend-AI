export interface AnalyticsKpi {
  id: string;
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  change: string;
  trend: "up" | "down" | "neutral";
  description: string;
  accent: "violet" | "emerald" | "cyan" | "amber" | "rose" | "fuchsia";
}

export interface AttendanceTrendPoint {
  label: string;
  rate: number;
  present: number;
  absent: number;
  sessions: number;
}

export interface TopPerformingClass {
  id: string;
  code: string;
  name: string;
  rate: number;
  students: number;
  trend: number;
  department: string;
}

export interface LowAttendanceAlert {
  id: string;
  type: "class" | "student";
  title: string;
  subtitle: string;
  rate: number;
  threshold: number;
  severity: "warning" | "critical";
  daysLow: number;
}

export interface ProxyStatPoint {
  label: string;
  attempts: number;
  confirmed: number;
  dismissed: number;
}

export interface BluetoothSessionPoint {
  day: string;
  sessions: number;
  avgDuration: number;
  devices: number;
}

export interface PieSegment {
  name: string;
  value: number;
  fill: string;
}

export interface AiVerificationPoint {
  label: string;
  rate: number;
  matches: number;
  failures: number;
}
