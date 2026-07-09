"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { filterClasses } from "@/lib/classes/utils";
import {
  useAssignClassClassroom,
  useAssignClassSchedule,
  useAssignClassStudents,
  useAssignClassSubjects,
  useClassSubjects,
  useClasses,
  useCreateClass,
  useDeleteClass,
  useUpdateClass,
} from "@/hooks/use-classes";
import type {
  ClassFormValues,
  ClassItem,
  ClassViewMode,
  Classroom,
  ScheduleSlot,
} from "@/types/class";
import { CLASS_COLORS } from "@/types/class";
import type { Student } from "@/types/student";

export function useClassManagement() {
  const classesQuery = useClasses();
  const subjectsQuery = useClassSubjects();
  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  const deleteClass = useDeleteClass();
  const assignStudentsMutation = useAssignClassStudents();
  const assignSubjectsMutation = useAssignClassSubjects();
  const assignScheduleMutation = useAssignClassSchedule();
  const assignClassroomMutation = useAssignClassClassroom();

  const classes = classesQuery.data ?? [];
  const subjects = subjectsQuery.data ?? [];
  const classrooms: Classroom[] = [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClassItem["status"]>(
    "all",
  );
  const [viewMode, setViewMode] = useState<ClassViewMode>("cards");

  const [formClass, setFormClass] = useState<ClassItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClassItem | null>(null);

  const [assignStudentsClass, setAssignStudentsClass] =
    useState<ClassItem | null>(null);
  const [assignSubjectsClass, setAssignSubjectsClass] =
    useState<ClassItem | null>(null);
  const [assignScheduleClass, setAssignScheduleClass] =
    useState<ClassItem | null>(null);
  const [assignClassroomClass, setAssignClassroomClass] =
    useState<ClassItem | null>(null);

  const isLoading =
    classesQuery.isLoading ||
    classesQuery.isFetching ||
    subjectsQuery.isLoading;

  const filteredClasses = useMemo(
    () => filterClasses(classes, search, statusFilter),
    [classes, search, statusFilter],
  );

  const activeCount = classes.filter((c) => c.status === "active").length;
  const totalEnrolled = classes.reduce(
    (sum, c) => sum + c.studentIds.length,
    0,
  );

  const openCreateForm = useCallback(() => {
    setFormClass(null);
    setIsFormOpen(true);
  }, []);

  const openEditForm = useCallback((cls: ClassItem) => {
    setFormClass(cls);
    setIsFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setIsFormOpen(false);
    setFormClass(null);
  }, []);

  const saveClass = useCallback(
    async (values: ClassFormValues) => {
      try {
        if (formClass) {
          await updateClass.mutateAsync({
            classId: formClass.id,
            payload: values,
          });
          toast.success(`${values.name} updated`);
        } else {
          const duplicate = classes.some((c) => c.code === values.code);
          if (duplicate) {
            toast.error("A class with this code already exists");
            return;
          }
          const color =
            values.color || CLASS_COLORS[classes.length % CLASS_COLORS.length]!;
          await createClass.mutateAsync({ ...values, color });
          toast.success(`${values.name} created`);
        }
        closeForm();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to save class";
        toast.error(message);
      }
    },
    [classes, closeForm, createClass, formClass, updateClass],
  );

  const requestDelete = useCallback((cls: ClassItem) => {
    setDeleteTarget(cls);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteClass.mutateAsync(deleteTarget.id);
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete class";
      toast.error(message);
    }
  }, [deleteClass, deleteTarget]);

  const cancelDelete = useCallback(() => setDeleteTarget(null), []);

  const assignStudents = useCallback(
    async (classId: string, studentIds: string[]) => {
      try {
        await assignStudentsMutation.mutateAsync({ classId, studentIds });
        toast.success(`${studentIds.length} students assigned`);
        setAssignStudentsClass(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to assign students";
        toast.error(message);
      }
    },
    [assignStudentsMutation],
  );

  const assignSubjects = useCallback(
    async (classId: string, subjectIds: string[]) => {
      try {
        await assignSubjectsMutation.mutateAsync({ classId, subjectIds });
        toast.success(`${subjectIds.length} subjects assigned`);
        setAssignSubjectsClass(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to assign subjects";
        toast.error(message);
      }
    },
    [assignSubjectsMutation],
  );

  const assignSchedule = useCallback(
    async (classId: string, schedule: ScheduleSlot[]) => {
      try {
        await assignScheduleMutation.mutateAsync({ classId, schedule });
        toast.success("Schedule updated");
        setAssignScheduleClass(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to update schedule";
        toast.error(message);
      }
    },
    [assignScheduleMutation],
  );

  const assignClassroom = useCallback(
    async (classId: string, classroomId: string | null) => {
      try {
        await assignClassroomMutation.mutateAsync({ classId, classroomId });
        toast.success(classroomId ? "Classroom assigned" : "Classroom removed");
        setAssignClassroomClass(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to assign classroom";
        toast.error(message);
      }
    },
    [assignClassroomMutation],
  );

  const getClassroom = useCallback(
    (classroomId: string | null) =>
      classrooms.find((r) => r.id === classroomId) ?? null,
    [classrooms],
  );

  const getSubject = useCallback(
    (subjectId: string) => subjects.find((s) => s.id === subjectId),
    [subjects],
  );

  const getStudents = useCallback((): Student[] => [], []);

  return {
    classes: filteredClasses,
    allClasses: classes,
    search,
    statusFilter,
    viewMode,
    isLoading,
    activeCount,
    totalEnrolled,
    subjects,
    classrooms,
    allStudents: [],
    formClass,
    isFormOpen,
    deleteTarget,
    assignStudentsClass,
    assignSubjectsClass,
    assignScheduleClass,
    assignClassroomClass,
    setSearch,
    setStatusFilter,
    setViewMode,
    openCreateForm,
    openEditForm,
    closeForm,
    saveClass,
    requestDelete,
    confirmDelete,
    cancelDelete,
    assignStudents,
    assignSubjects,
    assignSchedule,
    assignClassroom,
    getClassroom,
    getSubject,
    getStudents,
    setAssignStudentsClass,
    setAssignSubjectsClass,
    setAssignScheduleClass,
    setAssignClassroomClass,
  };
}

export type ClassManagement = ReturnType<typeof useClassManagement>;
