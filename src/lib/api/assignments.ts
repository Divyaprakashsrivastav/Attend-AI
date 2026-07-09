import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  apiUpload,
} from "@/lib/api/client";
import type {
  AssignmentFormValues,
  AssignmentSubmissionListResponse,
  AssignmentSubmitResponse,
  StudentAssignmentListResponse,
  TeacherAssignmentListResponse,
  TeacherAssignment,
} from "@/types/assignments";

export const assignmentsApi = {
  listTeacher: () => apiGet<TeacherAssignmentListResponse>("/assignments"),

  create: (values: AssignmentFormValues) =>
    apiPost<TeacherAssignment>("/assignments", {
      ...values,
      due_at: values.due_at || null,
      max_points: values.max_points ? Number(values.max_points) : null,
    }),

  update: (assignmentId: string, values: AssignmentFormValues) =>
    apiPut<TeacherAssignment>(`/assignments/${assignmentId}`, {
      title: values.title,
      description: values.description || null,
      instructions: values.instructions || null,
      due_at: values.due_at || null,
      status: values.status,
      similarity_threshold: values.similarity_threshold,
      max_points: values.max_points ? Number(values.max_points) : null,
    }),

  remove: (assignmentId: string) =>
    apiDelete<void>(`/assignments/${assignmentId}`),

  getSubmissions: (assignmentId: string) =>
    apiGet<AssignmentSubmissionListResponse>(
      `/assignments/${assignmentId}/submissions`,
    ),

  listStudent: () =>
    apiGet<StudentAssignmentListResponse>("/assignments/student"),

  submit: (
    assignmentId: string,
    files: File[],
    notes: string,
    onProgress?: (progress: number) => void,
  ) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append("files", file);
    }
    formData.append("notes", notes);
    return apiUpload<AssignmentSubmitResponse>(
      `/assignments/${assignmentId}/submit`,
      formData,
      onProgress,
    );
  },
};
