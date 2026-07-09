import type {
  AttendanceRangeFilter,
  SortDirection,
  Student,
  StudentFilters,
  StudentSortField,
} from "@/types/student";

export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export function matchesAttendanceRange(
  attendance: number,
  range: AttendanceRangeFilter,
): boolean {
  switch (range) {
    case "excellent":
      return attendance >= 90;
    case "good":
      return attendance >= 75 && attendance < 90;
    case "at-risk":
      return attendance < 75;
    default:
      return true;
  }
}

export function filterStudents(
  students: Student[],
  filters: StudentFilters,
): Student[] {
  const query = filters.search.trim().toLowerCase();

  return students.filter((student) => {
    if (
      filters.department !== "all" &&
      student.department !== filters.department
    ) {
      return false;
    }
    if (
      filters.semester !== "all" &&
      student.semester !== Number(filters.semester)
    ) {
      return false;
    }
    if (filters.section !== "all" && student.section !== filters.section) {
      return false;
    }
    if (!matchesAttendanceRange(student.attendance, filters.attendanceRange)) {
      return false;
    }
    if (!query) return true;

    return (
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.rollNumber.toLowerCase().includes(query) ||
      student.department.toLowerCase().includes(query)
    );
  });
}

export function sortStudents(
  students: Student[],
  field: StudentSortField,
  direction: SortDirection,
): Student[] {
  const sorted = [...students].sort((a, b) => {
    const aValue = a[field];
    const bValue = b[field];

    if (typeof aValue === "number" && typeof bValue === "number") {
      return aValue - bValue;
    }

    return String(aValue).localeCompare(String(bValue), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  return direction === "asc" ? sorted : sorted.reverse();
}

export function paginateStudents<T>(
  items: T[],
  page: number,
  pageSize: number,
): { data: T[]; total: number; totalPages: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    data: items.slice(start, start + pageSize),
    total,
    totalPages,
  };
}
