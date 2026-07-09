import { apiGet } from "@/lib/api/client";
import type { EnrollmentStudentListResponse } from "@/types/class-enrollment";

export interface StudentListQuery {
  search?: string;
  department?: string;
  semester?: string;
  section?: string;
}

function toQuery(filters: StudentListQuery) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.department && filters.department !== "all") {
    params.set("department", filters.department);
  }
  if (filters.semester && filters.semester !== "all") {
    params.set("semester", filters.semester);
  }
  if (filters.section && filters.section !== "all") {
    params.set("section", filters.section);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const studentsApi = {
  list: (filters: StudentListQuery = {}) =>
    apiGet<EnrollmentStudentListResponse>(`/students${toQuery(filters)}`),
};
