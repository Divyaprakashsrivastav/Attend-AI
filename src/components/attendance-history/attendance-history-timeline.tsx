"use client";

import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  UserX,
} from "lucide-react";

import {
  formatSessionDate,
  formatTimelineDate,
} from "@/lib/attendance-history/utils";
import { cn } from "@/lib/utils";
import type { AttendanceSessionEvent } from "@/types/attendance-history";

interface AttendanceHistoryTimelineProps {
  sessions: AttendanceSessionEvent[];
  selectedSessionId?: string | null;
  onSelectSession?: (sessionId: string) => void;
}

export function AttendanceHistoryTimeline({
  sessions,
  selectedSessionId,
  onSelectSession,
}: AttendanceHistoryTimelineProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold">Session timeline</h3>
        <p className="dashboard-muted text-xs">
          Recent class sessions and attendance outcomes
        </p>
      </div>

      <div className="relative max-h-[420px] overflow-y-auto pr-1">
        {sessions.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No sessions match your filters
          </p>
        ) : (
          <div className="relative space-y-0">
            <div className="absolute top-2 bottom-2 left-[17px] w-px bg-white/10" />
            {sessions.map((session, index) => (
              <button
                key={session.id}
                type="button"
                onClick={() => onSelectSession?.(session.id)}
                className={cn(
                  "relative flex w-full gap-4 pb-5 text-left",
                  onSelectSession && "transition hover:opacity-100",
                )}
              >
                <div
                  className={cn(
                    "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-900",
                    session.proxyFlags > 0
                      ? "text-fuchsia-400"
                      : "text-violet-400",
                  )}
                >
                  <Calendar className="size-4" />
                </div>

                <div
                  className={cn(
                    "min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.02] p-3",
                    selectedSessionId === session.id &&
                      "border-violet-500/40 bg-violet-500/[0.06]",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{session.className}</p>
                      <p className="text-xs text-muted-foreground">
                        {session.classCode} · {session.subjectName} ·{" "}
                        {session.startTime} – {session.endTime}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-violet-500/20 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                      {formatTimelineDate(session.date)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatSessionDate(session.date)}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="size-3" />
                      {session.present} present
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-400">
                      <UserX className="size-3" />
                      {session.absent} absent
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-400">
                      <Clock className="size-3" />
                      {session.late} late
                    </span>
                    {session.proxyFlags > 0 && (
                      <span className="inline-flex items-center gap-1 text-fuchsia-400">
                        <AlertTriangle className="size-3" />
                        {session.proxyFlags} proxy
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <MapPin className="size-3" />
                      {session.room}
                    </span>
                    <span className="text-[10px] font-medium text-cyan-400">
                      {session.attendanceRate}% attendance
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500"
                      style={{ width: `${session.attendanceRate}%` }}
                    />
                  </div>
                </div>

                {index === sessions.length - 1 ? null : null}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
