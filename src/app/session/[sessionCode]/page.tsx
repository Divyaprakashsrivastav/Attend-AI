"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  QrCode,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { attendanceApi } from "@/lib/api/attendance";
import { getSessionLookupError } from "@/lib/attendance-session/session-lookup-error";
import { formatDuration } from "@/lib/attendance-session/utils";
import { getAccessTokenFromCookie } from "@/lib/auth/session";
import { useAuth } from "@/providers/auth-provider";
import { useAuthStore } from "@/stores/auth-store";

function StatusCard({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-zinc-950/85 p-8 shadow-2xl shadow-black/30 backdrop-blur-2xl">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10">
        <AlertTriangle className="size-7 text-amber-300" />
      </div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export default function SessionCodePage() {
  const params = useParams<{ sessionCode: string }>();
  const router = useRouter();
  const { isAuthenticated, isHydrated, isLoading, user } = useAuth();
  const accessToken = useAuthStore((state) => state.accessToken);
  const sessionCode = params.sessionCode;
  const returnPath = `/session/${sessionCode}`;
  const hasCredential =
    Boolean(accessToken) || Boolean(getAccessTokenFromCookie());
  const [now, setNow] = useState(() => Date.now());

  const sessionQuery = useQuery({
    queryKey: ["attendance", "session-code", sessionCode],
    queryFn: () => attendanceApi.getSessionByCode(sessionCode),
    enabled: Boolean(sessionCode),
    retry: false,
  });
  const session = sessionQuery.data?.session ?? null;
  const countdownSeconds = useMemo(() => {
    if (!session) return 0;
    if (!session.expires_at) return session.timer.remaining_seconds;
    const expiresAt = new Date(session.expires_at).getTime();
    return Math.max(0, Math.floor((expiresAt - now) / 1000));
  }, [now, session]);

  const statusQuery = useQuery({
    queryKey: ["attendance", "session-status", sessionQuery.data?.session.id],
    queryFn: () => attendanceApi.getStatus(sessionQuery.data!.session.id),
    enabled:
      Boolean(sessionQuery.data?.session.id) &&
      isAuthenticated &&
      Boolean(user?.roles.includes("student")),
    retry: false,
  });

  useEffect(() => {
    if (
      !isHydrated ||
      isLoading ||
      sessionQuery.isLoading ||
      sessionQuery.isError
    ) {
      return;
    }
    if (!sessionQuery.data) return;
    if (!isAuthenticated && !hasCredential) {
      router.replace(
        `${AUTH_ROUTES.login}?next=${encodeURIComponent(returnPath)}`,
      );
    }
  }, [
    hasCredential,
    isAuthenticated,
    isHydrated,
    isLoading,
    returnPath,
    router,
    sessionQuery.data,
    sessionQuery.isError,
    sessionQuery.isLoading,
  ]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (
    sessionQuery.isLoading ||
    !isHydrated ||
    (hasCredential && !isAuthenticated)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Validating attendance session...
        </div>
      </div>
    );
  }

  if (sessionQuery.isError || !sessionQuery.data) {
    const lookupError = getSessionLookupError(sessionQuery.error);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title={lookupError.title}
          message={lookupError.message}
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.home}>Return home</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Student sign-in required"
          message="Sign in to continue with this attendance session."
        />
      </div>
    );
  }

  if (!user?.roles.includes("student")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Student access required"
          message="This QR flow is only available for student accounts enrolled in the class."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.dashboard}>Open dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (statusQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Checking enrollment and session access...
        </div>
      </div>
    );
  }

  if (statusQuery.isError || !statusQuery.data) {
    const message =
      statusQuery.error instanceof Error
        ? statusQuery.error.message
        : "You are not enrolled in this class.";
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Attendance access blocked"
          message={message}
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.studentDashboard}>Open student dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const verifiedSession = sessionQuery.data.session;
  const alreadyJoined = statusQuery.data.joined;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4 py-10 text-white">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div className="rounded-3xl border border-cyan-500/20 bg-zinc-950/85 p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur-2xl">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Badge
              variant="outline"
              className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
            >
              <QrCode className="mr-1 size-3.5" />
              Attendance Verification
            </Badge>
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            >
              <ShieldCheck className="mr-1 size-3.5" />
              Session Active
            </Badge>
          </div>

          <h1 className="text-3xl font-semibold">Attendance Verification</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Confirm this live class session before continuing with the existing
            student verification flow.
          </p>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <UserRoundCheck className="size-4 text-cyan-300" />
                Subject
              </div>
              <p className="mt-2 text-xl font-semibold">
                {verifiedSession.subject_name}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <ShieldCheck className="size-4 text-cyan-300" />
                Teacher
              </div>
              <p className="mt-2 text-xl font-semibold">
                {verifiedSession.teacher_name}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <QrCode className="size-4 text-cyan-300" />
                Class
              </div>
              <p className="mt-2 text-xl font-semibold">
                {verifiedSession.class_name}
              </p>
              <p className="mt-1 text-sm text-cyan-300/80">
                {verifiedSession.class_code}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <Clock3 className="size-4 text-cyan-300" />
                Time remaining
              </div>
              <p className="mt-2 text-xl font-semibold">
                {formatDuration(countdownSeconds)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <QrCode className="size-4 text-cyan-300" />
                Session code
              </div>
              <p className="mt-2 font-mono text-xl font-semibold tracking-[0.24em] text-cyan-300">
                {verifiedSession.session_code}
              </p>
            </div>
          </div>

          {alreadyJoined ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 text-emerald-300" />
                <div>
                  <p className="text-lg font-semibold text-emerald-200">
                    Attendance already submitted.
                  </p>
                  <p className="mt-1 text-sm text-emerald-100/75">
                    Your attendance for this session has already been recorded.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <Button
                className="h-14 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-500 text-base font-semibold text-white shadow-[0_18px_50px_rgba(34,211,238,0.22)] hover:from-cyan-400 hover:to-violet-400"
                onClick={() =>
                  router.push(
                    `/session/${verifiedSession.session_code}/bluetooth`,
                  )
                }
              >
                Join Attendance
                <ArrowRight className="ml-2 size-5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
