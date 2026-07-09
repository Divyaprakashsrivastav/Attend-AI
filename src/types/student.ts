export type StudentDepartment = string;
export type StudentSection = string;

export type BluetoothStatus = "connected" | "disconnected" | "pairing";
export type StudentStatus = "active" | "inactive" | "suspended";
export type AttendanceRangeFilter = "all" | "excellent" | "good" | "at-risk";
export type SortDirection = "asc" | "desc";

export type StudentSortField =
  | "name"
  | "rollNumber"
  | "department"
  | "semester"
  | "section"
  | "attendance"
  | "status";

export interface Student {
  id: string;
  photoUrl: string;
  rollNumber: string;
  name: string;
  email: string;
  department: StudentDepartment;
  semester: number;
  section: StudentSection;
  attendance: number;
  bluetoothStatus: BluetoothStatus;
  faceRegistered: boolean;
  deviceRegistered: boolean;
  status: StudentStatus;
}

export interface StudentFormValues {
  rollNumber: string;
  name: string;
  email: string;
  department: StudentDepartment;
  semester: number;
  section: StudentSection;
  attendance: number;
  bluetoothStatus: BluetoothStatus;
  faceRegistered: boolean;
  deviceRegistered: boolean;
  status: StudentStatus;
}

export interface StudentFilters {
  search: string;
  department: StudentDepartment | "all";
  semester: string;
  section: StudentSection | "all";
  attendanceRange: AttendanceRangeFilter;
}

export interface StudentSort {
  field: StudentSortField;
  direction: SortDirection;
}

export const DEFAULT_STUDENT_FILTERS: StudentFilters = {
  search: "",
  department: "all",
  semester: "all",
  section: "all",
  attendanceRange: "all",
};

export const DEFAULT_STUDENT_SORT: StudentSort = {
  field: "name",
  direction: "asc",
};
