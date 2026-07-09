"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { classEnrollmentApi } from "@/lib/api/class-enrollment";
import type { ClassEnrollmentFilters } from "@/types/class-enrollment";

export const CLASS_ENROLLMENT_ASSIGNED_KEY = "class-enrollment-assigned";
export const CLASS_ENROLLMENT_UNASSIGNED_KEY = "class-enrollment-unassigned";

function invalidateEnrollmentQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  classId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: [CLASS_ENROLLMENT_ASSIGNED_KEY, classId],
  });
  void queryClient.invalidateQueries({
    queryKey: [CLASS_ENROLLMENT_UNASSIGNED_KEY, classId],
  });
  void queryClient.invalidateQueries({ queryKey: ["classes"] });
  void queryClient.invalidateQueries({ queryKey: ["attendance"] });
}

export function useAssignedStudents(
  classId: string,
  filters: ClassEnrollmentFilters,
) {
  return useQuery({
    queryKey: [CLASS_ENROLLMENT_ASSIGNED_KEY, classId, filters],
    queryFn: async () => {
      const response = await classEnrollmentApi.listAssigned(classId, filters);
      return response.items;
    },
    enabled: Boolean(classId),
  });
}

export function useUnassignedStudents(
  classId: string,
  filters: ClassEnrollmentFilters,
) {
  return useQuery({
    queryKey: [CLASS_ENROLLMENT_UNASSIGNED_KEY, classId, filters],
    queryFn: async () => {
      const response = await classEnrollmentApi.listUnassigned(
        classId,
        filters,
      );
      return response.items;
    },
    enabled: Boolean(classId),
  });
}

export function useAssignStudentsToClass(classId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (studentIds: string[]) =>
      classEnrollmentApi.assignStudents(classId, studentIds),
    onSuccess: () => invalidateEnrollmentQueries(queryClient, classId),
  });
}

export function useRemoveStudentsFromClass(classId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (studentIds: string[]) => {
      await Promise.all(
        studentIds.map((studentId) =>
          classEnrollmentApi.removeStudent(classId, studentId),
        ),
      );
    },
    onSuccess: () => invalidateEnrollmentQueries(queryClient, classId),
  });
}
