"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { classesApi } from "@/lib/api/classes";
import type { ClassFormValues, ScheduleSlot } from "@/types/class";

export const CLASSES_QUERY_KEY = ["classes"] as const;
export const CLASS_SUBJECTS_QUERY_KEY = ["classes", "subjects"] as const;

function invalidateClassQueries(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  void queryClient.invalidateQueries({ queryKey: CLASSES_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: CLASS_SUBJECTS_QUERY_KEY });
}

export function useClasses() {
  return useQuery({
    queryKey: CLASSES_QUERY_KEY,
    queryFn: async () => {
      const response = await classesApi.list();
      return response.items;
    },
  });
}

export function useClassSubjects() {
  return useQuery({
    queryKey: CLASS_SUBJECTS_QUERY_KEY,
    queryFn: async () => {
      const response = await classesApi.listSubjects();
      return response.items;
    },
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ClassFormValues) => classesApi.create(payload),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useUpdateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      payload,
    }: {
      classId: string;
      payload: ClassFormValues;
    }) => classesApi.update(classId, payload),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useDeleteClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (classId: string) => classesApi.delete(classId),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useAssignClassStudents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      studentIds,
    }: {
      classId: string;
      studentIds: string[];
    }) => classesApi.assignStudents(classId, studentIds),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useAssignClassSubjects() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      subjectIds,
    }: {
      classId: string;
      subjectIds: string[];
    }) => classesApi.assignSubjects(classId, subjectIds),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useAssignClassSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      schedule,
    }: {
      classId: string;
      schedule: ScheduleSlot[];
    }) => classesApi.assignSchedule(classId, schedule),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}

export function useAssignClassClassroom() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      classId,
      classroomId,
    }: {
      classId: string;
      classroomId: string | null;
    }) => classesApi.assignClassroom(classId, classroomId),
    onSuccess: () => invalidateClassQueries(queryClient),
  });
}
