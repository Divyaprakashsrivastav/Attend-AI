"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Clock3, Loader2, Radio, UserCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/attendance-session/utils";
import type { JoinableSession } from "@/types/attendance-session-live";

interface AttendanceLiveBannerProps {
  session: JoinableSession;
  isJoining?: boolean;
  onJoin: (sessionId: string) => Promise<unknown>;
}

export function AttendanceLiveBanner({
  session,
  isJoining,
  onJoin,
}: AttendanceLiveBannerProps) {
  const alreadyJoined = session.joined || session.my_status === "PRESENT";
  const remainingTime = formatDuration(session.timer.remaining_seconds);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative sticky top-4 z-20 overflow-hidden rounded-2xl border border-emerald-400/25 bg-white/10 p-4 shadow-2xl shadow-emerald-950/20 backdrop-blur-2xl md:p-5"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.18),transparent_35%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.18),transparent_35%),linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))]" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20">
            <Radio className="size-5 text-emerald-400" />
          </div>
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-emerald-300">
                Attendance Session Live
              </span>
              <Badge
                variant="outline"
                className="border-emerald-500/40 text-emerald-400"
              >
                LIVE
              </Badge>
            </div>
            <div className="grid gap-1 text-sm text-muted-foreground md:grid-cols-3 md:gap-3">
              <p>
                <span className="text-foreground/80">Subject:</span>{" "}
                {session.subject_name}
              </p>
              <p>
                <span className="text-foreground/80">Teacher:</span>{" "}
                {session.teacher_name}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-cyan-300" />
                <span className="text-foreground/80">Remaining:</span>{" "}
                {remainingTime}
              </p>
            </div>
            <p className="mt-1 font-mono text-xs tracking-widest text-cyan-300/80">
              {session.class_name} · {session.session_code}
            </p>
          </div>
        </div>

        {alreadyJoined ? (
          <div className="relative flex self-start rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 sm:self-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  Attendance Recorded Successfully
                </p>
                <p className="text-xs text-emerald-100/70">
                  Status: {session.my_status ?? "PRESENT"}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <Button
            className="relative shrink-0 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:from-emerald-600 hover:to-cyan-600"
            disabled={isJoining}
            onClick={() => void onJoin(session.session_id)}
          >
            {isJoining ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <UserCheck className="mr-2 size-4" />
            )}
            Join Attendance
          </Button>
        )}
      </div>
    </motion.div>
  );
}
