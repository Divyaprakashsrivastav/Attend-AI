"use client";

import { useQuery } from "@tanstack/react-query";

import { studentApi } from "@/lib/api/student";

export function useStudentFaceStatus(enabled = true) {
  return useQuery({
    queryKey: ["student", "face-status"],
    queryFn: studentApi.getFaceStatus,
    enabled,
    staleTime: 30_000,
  });
}
