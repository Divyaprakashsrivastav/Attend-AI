export type ClassStatus = "active" | "archived";

export type DayOfWeek =
  "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export type ClassViewMode = "cards" | "table" | "calendar";

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subjectId: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
}

export interface Classroom {
  id: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
}

export interface ClassItem {
  id: string;
  name: string;
  code: string;
  description: string;
  department: string;
  semester: number;
  section: string;
  academicYear: string;
  studentIds: string[];
  subjectIds: string[];
  classroomId: string | null;
  schedule: ScheduleSlot[];
  status: ClassStatus;
  color: string;
}

export interface ClassFormValues {
  name: string;
  code: string;
  description: string;
  department: string;
  semester: number;
  section: string;
  academicYear: string;
  status: ClassStatus;
  color: string;
}

export const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
};

export const DAYS_OF_WEEK: DayOfWeek[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const CLASS_COLORS = [
  "violet",
  "emerald",
  "amber",
  "sky",
  "rose",
  "cyan",
  "fuchsia",
  "orange",
] as const;

export const DEFAULT_CLASS_FORM: ClassFormValues = {
  name: "",
  code: "",
  description: "",
  department: "Computer Science",
  semester: 1,
  section: "A",
  academicYear: "2024-25",
  status: "active",
  color: "violet",
};
