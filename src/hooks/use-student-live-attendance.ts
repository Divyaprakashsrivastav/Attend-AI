"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { attendanceApi } from "@/lib/api/attendance";
import { buildAttendanceJoinPayload } from "@/lib/attendance/join-signals";
import type { JoinableSession } from "@/types/attendance-session-live";

export const STUDENT_LIVE_ATTENDANCE_KEY = [
  "attendance",
  "student-active",
] as const;
export const STUDENT_ATTENDANCE_STATUS_KEY = [
  "attendance",
  "student-status",
] as const;

export function useStudentLiveAttendance() {
  const queryClient = useQueryClient();

  const activeQuery = useQuery({
    queryKey: STUDENT_LIVE_ATTENDANCE_KEY,
    queryFn: attendanceApi.getStudentActive,
    refetchInterval: 5_000,
  });

  const statusQuery = useQuery({
    queryKey: [
      ...STUDENT_ATTENDANCE_STATUS_KEY,
      activeQuery.data?.session_id ?? null,
    ],
    queryFn: () => attendanceApi.getStatus(activeQuery.data!.session_id),
    enabled: Boolean(activeQuery.data?.session_id),
    refetchInterval: activeQuery.data?.session_id ? 5_000 : false,
  });

  const activeSession: JoinableSession | null = useMemo(() => {
    const session = activeQuery.data;
    if (!session) return null;
    const status = statusQuery.data;
    if (!status) return session;
    return {
      ...session,
      joined: status.joined,
      my_status: status.my_status,
      joined_at: status.joined_at,
      timer: status.timer ?? session.timer,
    };
  }, [activeQuery.data, statusQuery.data]);

  const joinMutation = useMutation({
    mutationFn: async (sessionId: string) =>
      attendanceApi.join(await buildAttendanceJoinPayload(sessionId)),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: STUDENT_LIVE_ATTENDANCE_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: STUDENT_ATTENDANCE_STATUS_KEY,
      });
      toast.success("Attendance Recorded Successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return {
    activeSession,
    status: statusQuery.data ?? null,
    isLoading: activeQuery.isLoading || statusQuery.isLoading,
    isJoining: joinMutation.isPending,
    joinSession: joinMutation.mutateAsync,
    refetch: async () => {
      await activeQuery.refetch();
      if (activeQuery.data?.session_id) {
        await statusQuery.refetch();
      }
    },
  };
}
