import type {
  AttendanceDailyChartPoint,
  AttendanceHistoryFilters,
  AttendanceHistorySortField,
  AttendanceRecord,
  AttendanceSessionEvent,
  AttendanceStatusStats,
  SortDirection,
} from "@/types/attendance-history";

export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export function filterAttendanceRecords(
  records: AttendanceRecord[],
  filters: AttendanceHistoryFilters,
): AttendanceRecord[] {
  const query = filters.search.trim().toLowerCase();

  return records.filter((record) => {
    if (filters.dateFrom && record.sessionDate < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && record.sessionDate > filters.dateTo) {
      return false;
    }
    if (!query) return true;

    return (
      record.studentName.toLowerCase().includes(query) ||
      record.rollNumber.toLowerCase().includes(query) ||
      record.className.toLowerCase().includes(query) ||
      record.classCode.toLowerCase().includes(query) ||
      (record.room ?? "").toLowerCase().includes(query)
    );
  });
}

export function filterSessionsByClass(
  sessions: AttendanceSessionEvent[],
  classId: string,
): AttendanceSessionEvent[] {
  if (classId === "all") return sessions;
  return sessions.filter((session) => session.classId === classId);
}

export function sortAttendanceRecords(
  records: AttendanceRecord[],
  field: AttendanceHistorySortField,
  direction: SortDirection,
): AttendanceRecord[] {
  const sorted = [...records].sort((a, b) => {
    if (field === "sessionDate") {
      const aKey = `${a.sessionDate} ${a.sessionTime}`;
      const bKey = `${b.sessionDate} ${b.sessionTime}`;
      return aKey.localeCompare(bKey);
    }

    const aValue = a[field];
    const bValue = b[field];

    if (aValue === null && bValue === null) return 0;
    if (aValue === null) return 1;
    if (bValue === null) return -1;

    return String(aValue).localeCompare(String(bValue), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  return direction === "asc" ? sorted : sorted.reverse();
}

export function paginateItems<T>(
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

export function computeStatusStats(
  records: AttendanceRecord[],
): AttendanceStatusStats {
  return records.reduce(
    (acc, record) => {
      acc.total += 1;
      if (record.status === "present") acc.present += 1;
      if (record.status === "absent") acc.absent += 1;
      if (record.status === "late") acc.late += 1;
      if (record.status === "proxy-suspicion") acc.proxySuspicion += 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0, proxySuspicion: 0, total: 0 },
  );
}

export function buildDailyChartData(
  records: AttendanceRecord[],
): AttendanceDailyChartPoint[] {
  const map = new Map<string, AttendanceDailyChartPoint>();

  records.forEach((record) => {
    const existing = map.get(record.sessionDate) ?? {
      date: record.sessionDate,
      label: record.sessionDate.slice(5),
      present: 0,
      absent: 0,
      late: 0,
      proxy: 0,
    };

    if (record.status === "present") existing.present += 1;
    if (record.status === "absent") existing.absent += 1;
    if (record.status === "late") existing.late += 1;
    if (record.status === "proxy-suspicion") existing.proxy += 1;

    map.set(record.sessionDate, existing);
  });

  return [...map.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);
}

export function hasActiveAttendanceFilters(
  filters: AttendanceHistoryFilters,
): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.classId !== "all" ||
    filters.subjectId !== "all" ||
    filters.studentId !== "all" ||
    filters.dateFrom !== "" ||
    filters.dateTo !== ""
  );
}
