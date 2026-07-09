"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { assignmentsApi } from "@/lib/api/assignments";
import type { AssignmentFormValues } from "@/types/assignments";

export const TEACHER_ASSIGNMENTS_QUERY_KEY = [
  "assignments",
  "teacher",
] as const;
export const STUDENT_ASSIGNMENTS_QUERY_KEY = [
  "assignments",
  "student",
] as const;

function submissionsKey(assignmentId: string) {
  return ["assignments", "submissions", assignmentId] as const;
}

function invalidateAssignments(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({
    queryKey: TEACHER_ASSIGNMENTS_QUERY_KEY,
  });
  void queryClient.invalidateQueries({
    queryKey: STUDENT_ASSIGNMENTS_QUERY_KEY,
  });
}

export function useTeacherAssignments() {
  return useQuery({
    queryKey: TEACHER_ASSIGNMENTS_QUERY_KEY,
    queryFn: async () => {
      const response = await assignmentsApi.listTeacher();
      return response.items;
    },
  });
}

export function useAssignmentSubmissions(assignmentId: string | null) {
  return useQuery({
    queryKey: assignmentId
      ? submissionsKey(assignmentId)
      : ["assignments", "submissions"],
    queryFn: async () => {
      if (!assignmentId) throw new Error("Assignment id is required");
      return assignmentsApi.getSubmissions(assignmentId);
    },
    enabled: Boolean(assignmentId),
  });
}

export function useCreateAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AssignmentFormValues) => assignmentsApi.create(values),
    onSuccess: () => invalidateAssignments(queryClient),
  });
}

export function useUpdateAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      values,
    }: {
      assignmentId: string;
      values: AssignmentFormValues;
    }) => assignmentsApi.update(assignmentId, values),
    onSuccess: (_, variables) => {
      invalidateAssignments(queryClient);
      void queryClient.invalidateQueries({
        queryKey: submissionsKey(variables.assignmentId),
      });
    },
  });
}

export function useDeleteAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => assignmentsApi.remove(assignmentId),
    onSuccess: (_, assignmentId) => {
      invalidateAssignments(queryClient);
      void queryClient.invalidateQueries({
        queryKey: submissionsKey(assignmentId),
      });
    },
  });
}

export function useStudentAssignments() {
  return useQuery({
    queryKey: STUDENT_ASSIGNMENTS_QUERY_KEY,
    queryFn: async () => {
      const response = await assignmentsApi.listStudent();
      return response.items;
    },
  });
}

export function useSubmitAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      files,
      notes,
      onProgress,
    }: {
      assignmentId: string;
      files: File[];
      notes: string;
      onProgress?: (progress: number) => void;
    }) => assignmentsApi.submit(assignmentId, files, notes, onProgress),
    onSuccess: (_, variables) => {
      invalidateAssignments(queryClient);
      void queryClient.invalidateQueries({
        queryKey: submissionsKey(variables.assignmentId),
      });
    },
  });
}
