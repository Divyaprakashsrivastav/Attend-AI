import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  ClassFormValues,
  ClassItem,
  ScheduleSlot,
  Subject,
} from "@/types/class";

interface ClassListResponse {
  items: ClassItem[];
}

interface SubjectListResponse {
  items: Subject[];
}

export const classesApi = {
  list: () => apiGet<ClassListResponse>("/classes"),

  listSubjects: () => apiGet<SubjectListResponse>("/classes/subjects"),

  create: (payload: ClassFormValues) => apiPost<ClassItem>("/classes", payload),

  update: (classId: string, payload: ClassFormValues) =>
    apiPut<ClassItem>(`/classes/${classId}`, payload),

  delete: (classId: string) => apiDelete<void>(`/classes/${classId}`),

  assignStudents: (classId: string, studentIds: string[]) =>
    apiPut<ClassItem>(`/classes/${classId}/students`, { studentIds }),

  assignSubjects: (classId: string, subjectIds: string[]) =>
    apiPut<ClassItem>(`/classes/${classId}/subjects`, { subjectIds }),

  assignSchedule: (classId: string, schedule: ScheduleSlot[]) =>
    apiPut<ClassItem>(`/classes/${classId}/schedule`, { schedule }),

  assignClassroom: (classId: string, classroomId: string | null) =>
    apiPut<ClassItem>(`/classes/${classId}/classroom`, { classroomId }),
};
