export interface EnrollmentStudent {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  rollNumber: string;
  department: string | null;
  semester: number | null;
  section: string | null;
  faceRegistered: boolean;
  deviceRegistered: boolean;
  joinedAt: string | null;
}

export interface EnrollmentStudentListResponse {
  items: EnrollmentStudent[];
}

export interface ClassEnrollmentFilters {
  search: string;
  department: string;
  semester: string;
  section: string;
}

export const DEFAULT_CLASS_ENROLLMENT_FILTERS: ClassEnrollmentFilters = {
  search: "",
  department: "all",
  semester: "all",
  section: "all",
};
