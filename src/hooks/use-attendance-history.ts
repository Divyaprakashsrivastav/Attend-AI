"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { attendanceReportingApi } from "@/lib/api/attendance-reporting";
import { apiFetchBlob } from "@/lib/api/client";
import {
  buildDailyChartData,
  hasActiveAttendanceFilters,
  paginateItems,
  sortAttendanceRecords,
} from "@/lib/attendance-history/query";
import type {
  AttendanceHistoryFilters,
  AttendanceHistorySort,
  AttendanceHistorySortField,
  SortDirection,
} from "@/types/attendance-history";
import {
  DEFAULT_ATTENDANCE_HISTORY_FILTERS,
  DEFAULT_ATTENDANCE_HISTORY_SORT,
} from "@/types/attendance-history";
import type { AttendanceReportRecordResponse } from "@/types/attendance-reporting";

const HISTORY_QUERY_KEY = ["attendance", "reporting", "history"] as const;
const REPORT_QUERY_KEY = ["attendance", "reporting", "session-report"] as const;

function normalizeStatus(
  status: string,
  proxyScore: number | null,
): "present" | "absent" | "late" | "proxy-suspicion" {
  if ((proxyScore ?? 0) >= 70) return "proxy-suspicion";
  if (status === "LATE") return "late";
  if (status === "ABSENT") return "absent";
  return "present";
}

function normalizeVerification(
  method: string | null,
): "face+ble" | "ble" | "manual" | "none" {
  if (method === "BLUETOOTH_FACE") return "face+ble";
  if (method === "BLUETOOTH") return "ble";
  if (method === "MANUAL") return "manual";
  return "none";
}

function mapRecord(record: AttendanceReportRecordResponse) {
  return {
    id: record.id,
    sessionId: record.session_id,
    studentId: record.student_id,
    studentName: record.student_name,
    rollNumber: record.roll_number,
    photoUrl: record.photo_url ?? "",
    className: record.class_name,
    classCode: record.class_code,
    sessionDate: record.session_date,
    sessionTime: record.session_time,
    checkInTime: record.join_time
      ? new Date(record.join_time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null,
    status: normalizeStatus(record.status, record.proxy_score),
    verificationMethod: normalizeVerification(record.verification_method),
    proxyScore: record.proxy_score,
    room: record.room ?? "",
  };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function useAttendanceHistory() {
  const [filters, setFilters] = useState<AttendanceHistoryFilters>(
    DEFAULT_ATTENDANCE_HISTORY_FILTERS,
  );
  const [sort, setSort] = useState<AttendanceHistorySort>(
    DEFAULT_ATTENDANCE_HISTORY_SORT,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showFilters, setShowFilters] = useState(true);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );

  const historyQuery = useQuery({
    queryKey: [...HISTORY_QUERY_KEY, filters],
    queryFn: () => attendanceReportingApi.getHistory(filters),
  });

  const reportQuery = useQuery({
    queryKey: [...REPORT_QUERY_KEY, selectedSessionId],
    queryFn: () =>
      selectedSessionId
        ? attendanceReportingApi.getReport(selectedSessionId)
        : Promise.resolve(null),
    enabled: Boolean(selectedSessionId),
  });

  const filteredRecords = useMemo(
    () => (historyQuery.data?.items ?? []).map(mapRecord),
    [historyQuery.data],
  );

  const sortedRecords = useMemo(
    () => sortAttendanceRecords(filteredRecords, sort.field, sort.direction),
    [filteredRecords, sort],
  );

  const pagination = useMemo(
    () => paginateItems(sortedRecords, page, pageSize),
    [sortedRecords, page, pageSize],
  );

  const stats = useMemo(() => {
    const raw = historyQuery.data?.stats;
    return {
      present: raw?.present ?? 0,
      absent: raw?.absent ?? 0,
      late: raw?.late ?? 0,
      proxySuspicion: raw?.proxy_suspicion ?? 0,
      total: raw?.total ?? 0,
    };
  }, [historyQuery.data]);

  const chartData = useMemo(
    () => buildDailyChartData(filteredRecords),
    [filteredRecords],
  );

  const timelineSessions = useMemo(
    () =>
      (historyQuery.data?.sessions ?? []).map((session) => ({
        id: session.id,
        classId: session.class_id,
        className: session.class_name,
        classCode: session.class_code,
        subjectName: session.subject_name,
        date: session.date,
        startTime: session.start_time,
        endTime: session.end_time,
        room: session.room,
        present: session.present,
        absent: session.absent,
        late: session.late,
        proxyFlags: session.proxy_flags,
        totalStudents: session.total_students,
        attendanceRate: session.attendance_rate,
      })),
    [historyQuery.data],
  );

  const hasActiveFilters = hasActiveAttendanceFilters(filters);

  const updateFilters = useCallback(
    (patch: Partial<AttendanceHistoryFilters>) => {
      setFilters((prev) => ({ ...prev, ...patch }));
      setPage(1);
    },
    [],
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_ATTENDANCE_HISTORY_FILTERS);
    setPage(1);
  }, []);

  const toggleSort = useCallback((field: AttendanceHistorySortField) => {
    setSort((prev) => ({
      field,
      direction:
        prev.field === field && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const setSortDirection = useCallback((direction: SortDirection) => {
    setSort((prev) => ({ ...prev, direction }));
  }, []);

  const exportCsv = useCallback(async () => {
    try {
      const { blob, filename } = await apiFetchBlob(
        attendanceReportingApi.exportExcelUrl(filters),
      );
      downloadBlob(blob, filename ?? "attendance-report.xls");
      toast.success("Excel export downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed");
    }
  }, [filters]);

  const exportPdf = useCallback(async () => {
    try {
      const { blob, filename } = await apiFetchBlob(
        attendanceReportingApi.exportPdfUrl(filters),
      );
      downloadBlob(blob, filename ?? "attendance-report.pdf");
      toast.success("PDF export downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed");
    }
  }, [filters]);

  return {
    records: pagination.data,
    allFilteredRecords: filteredRecords,
    timelineSessions,
    chartData,
    stats,
    filters,
    sort,
    page,
    pageSize,
    totalCount: pagination.total,
    totalPages: pagination.totalPages,
    showFilters,
    isLoading: historyQuery.isLoading,
    isError: historyQuery.isError,
    hasActiveFilters,
    classOptions: historyQuery.data?.class_options ?? [],
    subjectOptions: historyQuery.data?.subject_options ?? [],
    studentOptions: historyQuery.data?.student_options ?? [],
    updateFilters,
    resetFilters,
    toggleSort,
    setSortDirection,
    setPage,
    setPageSize,
    setShowFilters,
    exportCsv,
    exportPdf,
    selectedSessionId,
    setSelectedSessionId,
    sessionReport: reportQuery.data,
    isSessionReportLoading: reportQuery.isLoading,
  };
}

export type AttendanceHistoryState = ReturnType<typeof useAttendanceHistory>;
