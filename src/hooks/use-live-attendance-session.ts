"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useClassSubjects, useClasses } from "@/hooks/use-classes";
import { attendanceApi } from "@/lib/api/attendance";
import { getAttendanceSessionWsUrl } from "@/lib/api/config";
import { useAuthStore } from "@/stores/auth-store";
import type {
  SessionCatalog,
  SessionDetail,
  SessionLiveUpdate,
  StartSessionPayload,
} from "@/types/attendance-session-live";

export function useLiveAttendanceSession() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const wsRef = useRef<WebSocket | null>(null);
  const [liveDetail, setLiveDetail] = useState<SessionDetail | null>(null);

  const classesQuery = useClasses();
  const subjectsQuery = useClassSubjects();

  const catalog = useMemo<SessionCatalog | undefined>(() => {
    if (!classesQuery.data) return undefined;
    const subjectMap = new Map(
      (subjectsQuery.data ?? []).map((subject) => [subject.id, subject]),
    );
    return {
      courses: classesQuery.data.map((cls) => {
        const subjectId = cls.subjectIds[0] ?? "";
        return {
          id: cls.id,
          code: cls.code,
          name: cls.name,
          section: cls.section,
          subject_id: subjectId,
          subject_name: subjectMap.get(subjectId)?.name ?? cls.name,
        };
      }),
      subjects: (subjectsQuery.data ?? []).map((subject) => ({
        id: subject.id,
        code: subject.code,
        name: subject.name,
      })),
    };
  }, [classesQuery.data, subjectsQuery.data]);

  const isCatalogLoading = classesQuery.isLoading || subjectsQuery.isLoading;

  const activeQuery = useQuery({
    queryKey: ["attendance", "active"],
    queryFn: attendanceApi.getActive,
    refetchInterval: (query) => {
      const session = query.state.data?.session;
      if (session && session.status !== "CLOSED") return 2_000;
      return 30_000;
    },
  });

  const historyQuery = useQuery({
    queryKey: ["attendance", "history"],
    queryFn: () => attendanceApi.getHistory(),
  });

  useEffect(() => {
    if (activeQuery.data && !wsRef.current) {
      setLiveDetail(activeQuery.data);
    }
  }, [activeQuery.data]);

  const applyUpdate = useCallback((update: SessionLiveUpdate) => {
    setLiveDetail({
      session: update.session,
      records: update.records,
      events: update.events,
    });
  }, []);

  useEffect(() => {
    const sessionId = liveDetail?.session.id;
    if (!sessionId || !accessToken) return;
    if (liveDetail.session.status === "CLOSED") return;

    const wsUrl = getAttendanceSessionWsUrl(sessionId, accessToken);
    if (!wsUrl) return;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string) as SessionLiveUpdate;
        if (data.type === "session_update") {
          applyUpdate(data);
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      toast.error("Live connection interrupted");
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [
    liveDetail?.session.id,
    liveDetail?.session.status,
    accessToken,
    applyUpdate,
  ]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["attendance"] });
  };

  const startMutation = useMutation({
    mutationFn: (payload: StartSessionPayload) => attendanceApi.start(payload),
    onSuccess: (data) => {
      setLiveDetail(data);
      invalidate();
      toast.success(`Session ${data.session.session_code} started`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const endMutation = useMutation({
    mutationFn: (sessionId: string) => attendanceApi.end(sessionId),
    onSuccess: (data) => {
      setLiveDetail(data);
      invalidate();
      toast.success("Session ended");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pauseMutation = useMutation({
    mutationFn: (sessionId: string) => attendanceApi.pause(sessionId),
    onSuccess: (data) => {
      setLiveDetail(data);
      toast.info("Session paused");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resumeMutation = useMutation({
    mutationFn: (sessionId: string) => attendanceApi.resume(sessionId),
    onSuccess: (data) => {
      setLiveDetail(data);
      toast.success("Session resumed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const loadHistory = useCallback(
    async (search?: string, status?: string) => {
      const data = await attendanceApi.getHistory({ search, status });
      queryClient.setQueryData(["attendance", "history"], data);
      return data;
    },
    [queryClient],
  );

  const loadSessionDetail = useCallback(async (sessionId: string) => {
    return attendanceApi.getSession(sessionId);
  }, []);

  return {
    catalog,
    isCatalogLoading,
    activeSession: liveDetail,
    isActiveLoading: activeQuery.isLoading,
    history: historyQuery.data?.items ?? [],
    isHistoryLoading: historyQuery.isLoading,
    startSession: startMutation.mutateAsync,
    endSession: endMutation.mutateAsync,
    pauseSession: pauseMutation.mutateAsync,
    resumeSession: resumeMutation.mutateAsync,
    isStarting: startMutation.isPending,
    isEnding: endMutation.isPending,
    loadHistory,
    loadSessionDetail,
    refetchActive: activeQuery.refetch,
  };
}
