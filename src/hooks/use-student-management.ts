"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { authApi } from "@/lib/api/client";
import { attendanceReportingApi } from "@/lib/api/attendance-reporting";
import { studentsApi } from "@/lib/api/students";
import { downloadStudentsCsv, parseStudentsCsv } from "@/lib/students/csv";
import { getStudentPhotoUrl } from "@/lib/students/photo";
import {
  filterStudents,
  paginateStudents,
  sortStudents,
} from "@/lib/students/query";
import { useUserProfile } from "@/hooks/use-user-profile";
import type { EnrollmentStudent } from "@/types/class-enrollment";
import type {
  Student,
  StudentFilters,
  StudentFormValues,
  StudentSort,
  StudentSortField,
  SortDirection,
} from "@/types/student";
import { DEFAULT_STUDENT_FILTERS, DEFAULT_STUDENT_SORT } from "@/types/student";

const DEFAULT_STUDENT_PASSWORD = "Welcome123!";

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? "Student";
  const lastName = parts.slice(1).join(" ") || firstName;
  return { firstName, lastName };
}

function mapEnrollmentToStudent(
  item: EnrollmentStudent,
  attendanceByStudentId: Map<string, number>,
): Student {
  return {
    id: item.id,
    photoUrl: item.avatarUrl ?? getStudentPhotoUrl(item.name, item.rollNumber),
    rollNumber: item.rollNumber,
    name: item.name,
    email: item.email,
    department: item.department ?? "",
    semester: item.semester ?? 1,
    section: item.section ?? "",
    attendance: attendanceByStudentId.get(item.id) ?? 0,
    bluetoothStatus: "disconnected",
    faceRegistered: item.faceRegistered,
    deviceRegistered: item.deviceRegistered,
    status: "active",
  };
}

interface UseStudentManagementOptions {
  initialLoading?: boolean;
}

export function useStudentManagement(
  options: UseStudentManagementOptions = {},
) {
  const { initialLoading = true } = options;
  const queryClient = useQueryClient();
  const { profile } = useUserProfile();

  const [filters, setFilters] = useState<StudentFilters>(
    DEFAULT_STUDENT_FILTERS,
  );
  const [sort, setSort] = useState<StudentSort>(DEFAULT_STUDENT_SORT);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [profileStudent, setProfileStudent] = useState<Student | null>(null);
  const [formStudent, setFormStudent] = useState<Student | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | Student[] | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);

  const serverFilters = useMemo(
    () => ({
      search: filters.search,
      department: filters.department,
      semester: filters.semester,
      section: filters.section,
    }),
    [filters.department, filters.search, filters.section, filters.semester],
  );

  const studentsQuery = useQuery({
    queryKey: ["students", "institution", serverFilters],
    queryFn: () => studentsApi.list(serverFilters),
    enabled: Boolean(profile),
  });

  const analyticsQuery = useQuery({
    queryKey: ["attendance", "reporting", "analytics"],
    queryFn: attendanceReportingApi.getAnalytics,
    enabled: Boolean(profile),
  });

  const attendanceByStudentId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of analyticsQuery.data?.top_absentees ?? []) {
      map.set(item.student_id, item.attendance_percentage);
    }
    return map;
  }, [analyticsQuery.data?.top_absentees]);

  const students = useMemo(
    () =>
      (studentsQuery.data?.items ?? []).map((item) =>
        mapEnrollmentToStudent(item, attendanceByStudentId),
      ),
    [attendanceByStudentId, studentsQuery.data?.items],
  );

  const isLoading =
    (initialLoading && studentsQuery.isLoading) ||
    studentsQuery.isLoading ||
    isSaving;

  useEffect(() => {
    setPage(1);
    setSelectedIds(new Set());
  }, [filters, sort, pageSize]);

  const filteredStudents = useMemo(
    () => filterStudents(students, filters),
    [students, filters],
  );

  const sortedStudents = useMemo(
    () => sortStudents(filteredStudents, sort.field, sort.direction),
    [filteredStudents, sort],
  );

  const pagination = useMemo(
    () => paginateStudents(sortedStudents, page, pageSize),
    [sortedStudents, page, pageSize],
  );

  const pageStudentIds = useMemo(
    () => pagination.data.map((student) => student.id),
    [pagination.data],
  );

  const isAllPageSelected =
    pageStudentIds.length > 0 &&
    pageStudentIds.every((id) => selectedIds.has(id));

  const isSomePageSelected =
    pageStudentIds.some((id) => selectedIds.has(id)) && !isAllPageSelected;

  const selectedStudents = useMemo(
    () => students.filter((student) => selectedIds.has(student.id)),
    [students, selectedIds],
  );

  const refreshStudents = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["students", "institution"],
    });
  }, [queryClient]);

  const updateFilters = useCallback((patch: Partial<StudentFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
    setSelectedIds(new Set());
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_STUDENT_FILTERS);
    setPage(1);
    setSelectedIds(new Set());
  }, []);

  const toggleSort = useCallback((field: StudentSortField) => {
    setSort((prev) => {
      if (prev.field === field) {
        return {
          field,
          direction: prev.direction === "asc" ? "desc" : "asc",
        };
      }
      return { field, direction: "asc" as SortDirection };
    });
    setPage(1);
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAllPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllPageSelected) {
        pageStudentIds.forEach((id) => next.delete(id));
      } else {
        pageStudentIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, [isAllPageSelected, pageStudentIds]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const openAddForm = useCallback(() => {
    setFormStudent(null);
    setIsFormOpen(true);
  }, []);

  const openEditForm = useCallback((student: Student) => {
    setFormStudent(student);
    setIsFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setIsFormOpen(false);
    setFormStudent(null);
  }, []);

  const registerStudent = useCallback(
    async (values: StudentFormValues) => {
      if (!profile?.institutionName) {
        toast.error("Institution profile is required before adding students");
        return false;
      }

      const duplicate = students.some(
        (student) => student.rollNumber === values.rollNumber,
      );
      if (duplicate) {
        toast.error("A student with this roll number already exists");
        return false;
      }

      const { firstName, lastName } = splitName(values.name);
      setIsSaving(true);
      try {
        await authApi.register({
          email: values.email.trim().toLowerCase(),
          password: DEFAULT_STUDENT_PASSWORD,
          first_name: firstName,
          last_name: lastName,
          role: "student",
          institution_name: profile.institutionName,
          roll_number: values.rollNumber.trim(),
          department: values.department,
          semester: values.semester,
          section: values.section,
        });
        await refreshStudents();
        toast.success(
          `${values.name} added. Temporary password: ${DEFAULT_STUDENT_PASSWORD}`,
        );
        return true;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to add student";
        toast.error(message);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [profile?.institutionName, refreshStudents, students],
  );

  const saveStudent = useCallback(
    async (values: StudentFormValues) => {
      if (formStudent) {
        toast.message(
          "Student account details are updated by the student from their dashboard.",
        );
        closeForm();
        return;
      }

      const created = await registerStudent(values);
      if (created) closeForm();
    },
    [closeForm, formStudent, registerStudent],
  );

  const requestDelete = useCallback((target: Student | Student[]) => {
    setDeleteTarget(target);
  }, []);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    toast.error("Student account deletion is not available in this release.");
    setDeleteTarget(null);
  }, [deleteTarget]);

  const cancelDelete = useCallback(() => setDeleteTarget(null), []);

  const bulkDelete = useCallback(() => {
    if (selectedStudents.length === 0) return;
    requestDelete(selectedStudents);
  }, [requestDelete, selectedStudents]);

  const exportCsv = useCallback(
    (scope: "all" | "filtered" | "selected" = "filtered") => {
      const data =
        scope === "all"
          ? students
          : scope === "selected"
            ? selectedStudents
            : sortedStudents;

      if (data.length === 0) {
        toast.error("No students to export");
        return;
      }

      downloadStudentsCsv(data);
      toast.success(`Exported ${data.length} students`);
    },
    [selectedStudents, sortedStudents, students],
  );

  const importCsv = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        void (async () => {
          const text = String(reader.result ?? "");
          const { students: imported, errors } = parseStudentsCsv(text);

          if (imported.length === 0) {
            toast.error(errors[0] ?? "No valid students found in CSV");
            return;
          }

          const existingRolls = new Set(students.map((s) => s.rollNumber));
          const unique = imported.filter((row) => {
            if (existingRolls.has(row.rollNumber)) return false;
            existingRolls.add(row.rollNumber);
            return true;
          });

          if (unique.length === 0) {
            toast.error("All students in CSV already exist");
            return;
          }

          setIsSaving(true);
          let created = 0;
          for (const row of unique) {
            const ok = await registerStudent(row);
            if (ok) created += 1;
          }
          setIsSaving(false);

          if (created > 0) {
            toast.success(`Imported ${created} students`);
          }
          if (errors.length > 0) {
            toast.warning(`${errors.length} rows skipped due to errors`);
          }
        })();
      };
      reader.readAsText(file);
    },
    [registerStudent, students],
  );

  const hasActiveFilters =
    filters.search !== "" ||
    filters.department !== "all" ||
    filters.semester !== "all" ||
    filters.section !== "all" ||
    filters.attendanceRange !== "all";

  return {
    students,
    filters,
    sort,
    page,
    pageSize,
    pageStudents: pagination.data,
    totalCount: pagination.total,
    totalPages: pagination.totalPages,
    selectedIds,
    selectedStudents,
    isLoading,
    isAllPageSelected,
    isSomePageSelected,
    hasActiveFilters,
    profileStudent,
    formStudent,
    isFormOpen,
    deleteTarget,
    setPage,
    setPageSize,
    updateFilters,
    resetFilters,
    toggleSort,
    toggleSelect,
    toggleSelectAllPage,
    clearSelection,
    openAddForm,
    openEditForm,
    closeForm,
    saveStudent,
    requestDelete,
    confirmDelete,
    cancelDelete,
    bulkDelete,
    exportCsv,
    importCsv,
    setProfileStudent,
  };
}

export type StudentManagement = ReturnType<typeof useStudentManagement>;
