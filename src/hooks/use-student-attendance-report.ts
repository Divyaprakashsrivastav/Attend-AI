"use client";

import { useQuery } from "@tanstack/react-query";

import { attendanceReportingApi } from "@/lib/api/attendance-reporting";

export function useStudentAttendanceReport() {
  return useQuery({
    queryKey: ["attendance", "reporting", "student"],
    queryFn: attendanceReportingApi.getStudent,
  });
}
