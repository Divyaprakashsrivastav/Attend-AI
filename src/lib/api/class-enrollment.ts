import { apiDelete, apiGet, apiPost } from "@/lib/api/client";
import type {
  ClassEnrollmentFilters,
  EnrollmentStudentListResponse,
} from "@/types/class-enrollment";

function toQuery(filters: ClassEnrollmentFilters) {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.department !== "all")
    params.set("department", filters.department);
  if (filters.semester !== "all") params.set("semester", filters.semester);
  if (filters.section !== "all") params.set("section", filters.section);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const classEnrollmentApi = {
  listAssigned: (classId: string, filters: ClassEnrollmentFilters) =>
    apiGet<EnrollmentStudentListResponse>(
      `/classes/${classId}/students${toQuery(filters)}`,
    ),

  listUnassigned: (classId: string, filters: ClassEnrollmentFilters) => {
    const params = new URLSearchParams();
    params.set("classId", classId);
    if (filters.search.trim()) params.set("search", filters.search.trim());
    if (filters.department !== "all")
      params.set("department", filters.department);
    if (filters.semester !== "all") params.set("semester", filters.semester);
    if (filters.section !== "all") params.set("section", filters.section);
    return apiGet<EnrollmentStudentListResponse>(
      `/students/unassigned?${params.toString()}`,
    );
  },

  assignStudents: (classId: string, studentIds: string[]) =>
    apiPost<EnrollmentStudentListResponse>(`/classes/${classId}/students`, {
      studentIds,
    }),

  removeStudent: (classId: string, studentId: string) =>
    apiDelete<void>(`/classes/${classId}/students/${studentId}`),
};
