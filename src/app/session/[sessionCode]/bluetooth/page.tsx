"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Bluetooth,
  CheckCircle2,
  Clock3,
  Loader2,
  Radio,
  ShieldCheck,
  Signal,
  Smartphone,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { useSessionBluetoothVerification } from "@/hooks/use-session-bluetooth-verification";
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

function stateLabel(state: string) {
  switch (state) {
    case "scanning":
      return "Scanning...";
    case "permission_required":
      return "Permission Required";
    case "teacher_found":
      return "Teacher Device Found";
    case "verification_failed":
      return "Verification Failed";
    case "verified_successfully":
      return "Verified Successfully";
    case "waiting":
    default:
      return "Waiting";
  }
}

function stateTone(state: string) {
  switch (state) {
    case "teacher_found":
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
    case "verified_successfully":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "verification_failed":
      return "border-rose-500/30 bg-rose-500/10 text-rose-300";
    case "permission_required":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "scanning":
      return "border-violet-500/30 bg-violet-500/10 text-violet-300";
    case "waiting":
    default:
      return "border-white/10 bg-white/[0.05] text-zinc-200";
  }
}

export default function SessionBluetoothVerificationPage() {
  const params = useParams<{ sessionCode: string }>();
  const router = useRouter();
  const { isAuthenticated, isHydrated, isLoading, user } = useAuth();
  const accessToken = useAuthStore((state) => state.accessToken);
  const sessionCode = params.sessionCode;
  const returnPath = `/session/${sessionCode}/bluetooth`;
  const facePath = `/session/${sessionCode}/face`;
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

  const bluetooth = useSessionBluetoothVerification(
    sessionQuery.data?.session.id ?? null,
    {
      enabled: isAuthenticated && Boolean(user?.roles.includes("student")),
    },
  );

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

  useEffect(() => {
    if (bluetooth.verificationState !== "verified_successfully") return;
    const redirectTimer = window.setTimeout(() => {
      router.replace(facePath);
    }, 1200);
    return () => window.clearTimeout(redirectTimer);
  }, [bluetooth.verificationState, facePath, router]);

  if (
    sessionQuery.isLoading ||
    !isHydrated ||
    (hasCredential && !isAuthenticated)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Preparing Bluetooth verification...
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
          message="Sign in to continue with Bluetooth verification."
        />
      </div>
    );
  }

  if (!user?.roles.includes("student")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Student access required"
          message="This verification step is only available for student accounts enrolled in the class."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.dashboard}>Open dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (statusQuery.isLoading || bluetooth.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Loading Bluetooth verification status...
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

  if (alreadyJoined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Attendance already submitted."
          message="Your attendance for this session has already been recorded."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.studentDashboard}>Open student dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.2),transparent_30%),#09090b] px-4 py-10 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            className="text-zinc-300 hover:bg-white/5 hover:text-white"
            onClick={() => router.push(`/session/${sessionCode}`)}
          >
            <ArrowLeft className="mr-2 size-4" />
            Back to session
          </Button>
          <Badge
            variant="outline"
            className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
          >
            <Clock3 className="mr-1 size-3.5" />
            {formatDuration(countdownSeconds)} remaining
          </Badge>
        </div>

        <div className="overflow-hidden rounded-[2rem] border border-cyan-500/20 bg-zinc-950/85 shadow-[0_32px_120px_rgba(34,211,238,0.16)] backdrop-blur-2xl">
          <div className="border-b border-white/10 p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <Badge
                    variant="outline"
                    className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                  >
                    <Bluetooth className="mr-1 size-3.5" />
                    Bluetooth Verification
                  </Badge>
                  <Badge
                    variant="outline"
                    className={stateTone(bluetooth.verificationState)}
                  >
                    {stateLabel(bluetooth.verificationState)}
                  </Badge>
                </div>

                <h1 className="text-3xl font-semibold">
                  Bluetooth Verification
                </h1>
                <p className="mt-3 text-sm leading-6 text-zinc-300">
                  To prevent proxy attendance, your device must detect the
                  teacher&apos;s nearby Bluetooth device.
                </p>
              </div>

              <motion.div
                animate={
                  bluetooth.verificationState === "scanning"
                    ? { rotate: 360 }
                    : { rotate: 0 }
                }
                transition={
                  bluetooth.verificationState === "scanning"
                    ? { duration: 2.4, repeat: Infinity, ease: "linear" }
                    : { duration: 0.4 }
                }
                className="relative mx-auto flex size-28 shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10 lg:mx-0"
              >
                {(bluetooth.verificationState === "scanning" ||
                  bluetooth.verificationState === "teacher_found") && (
                  <>
                    <motion.span
                      animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
                      transition={{ duration: 1.8, repeat: Infinity }}
                      className="absolute inset-0 rounded-full border border-cyan-400/40"
                    />
                    <motion.span
                      animate={{ scale: [1, 1.55, 1], opacity: [0.4, 0, 0.4] }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        delay: 0.35,
                      }}
                      className="absolute inset-0 rounded-full border border-violet-400/30"
                    />
                  </>
                )}
                <Bluetooth className="size-12 text-cyan-300" />
              </motion.div>
            </div>
          </div>

          <div className="grid gap-6 p-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-zinc-400">
                      Status Card
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold">
                      {stateLabel(bluetooth.verificationState)}
                    </h2>
                  </div>
                  {bluetooth.verificationState === "verified_successfully" ? (
                    <CheckCircle2 className="size-8 text-emerald-300" />
                  ) : bluetooth.verificationState === "scanning" ? (
                    <Loader2 className="size-8 animate-spin text-cyan-300" />
                  ) : (
                    <Radio className="size-8 text-cyan-300" />
                  )}
                </div>

                <p className="mt-3 text-sm leading-6 text-zinc-300">
                  {bluetooth.message}
                </p>

                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-zinc-400">
                    <span>Progress Indicator</span>
                    <span>{bluetooth.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      animate={{ width: `${bluetooth.progress}%` }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-400"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <Button
                    className="h-14 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-500 text-base font-semibold text-white shadow-[0_18px_50px_rgba(34,211,238,0.22)] hover:from-cyan-400 hover:to-violet-400"
                    onClick={() => void bluetooth.startVerification()}
                    disabled={
                      bluetooth.isVerifying ||
                      bluetooth.verificationState === "verified_successfully"
                    }
                  >
                    {bluetooth.isVerifying ? (
                      <>
                        <Loader2 className="mr-2 size-5 animate-spin" />
                        Verifying Bluetooth
                      </>
                    ) : bluetooth.verificationState ===
                      "verified_successfully" ? (
                      <>
                        <CheckCircle2 className="mr-2 size-5" />
                        Verified Successfully
                      </>
                    ) : (
                      <>
                        <Bluetooth className="mr-2 size-5" />
                        Verify Bluetooth
                      </>
                    )}
                  </Button>
                </div>

                {bluetooth.verificationState === "verification_failed" && (
                  <p className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-100">
                    Teacher Bluetooth beacon not found. Move closer and try
                    again.
                  </p>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <MetricCard
                  icon={<ShieldCheck className="size-4 text-cyan-300" />}
                  label="Teacher"
                  value={verifiedSession.teacher_name}
                />
                <MetricCard
                  icon={<Smartphone className="size-4 text-cyan-300" />}
                  label="Beacon"
                  value={bluetooth.status?.beacon_name ?? "Waiting"}
                />
                <MetricCard
                  icon={<Signal className="size-4 text-cyan-300" />}
                  label="Signal strength"
                  value={
                    bluetooth.signalStrength !== null
                      ? `${bluetooth.signalStrength} dBm`
                      : `Threshold ${bluetooth.status?.rssi_threshold ?? -70} dBm`
                  }
                />
                <MetricCard
                  icon={<Clock3 className="size-4 text-cyan-300" />}
                  label="Verification method"
                  value={bluetooth.status?.verification_method ?? "Bluetooth"}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
                  Session
                </p>
                <div className="mt-4 space-y-4">
                  <SessionRow
                    label="Subject"
                    value={verifiedSession.subject_name}
                  />
                  <SessionRow
                    label="Class"
                    value={verifiedSession.class_name}
                  />
                  <SessionRow
                    label="Session code"
                    value={verifiedSession.session_code}
                    mono
                  />
                  <SessionRow
                    label="Device name"
                    value={
                      bluetooth.deviceName ??
                      bluetooth.status?.device_name ??
                      "Awaiting teacher device"
                    }
                  />
                  <SessionRow
                    label="Estimated distance"
                    value={
                      bluetooth.estimatedDistanceMeters !== null
                        ? `${bluetooth.estimatedDistanceMeters.toFixed(2)} m`
                        : "Awaiting detection"
                    }
                  />
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-zinc-300">
                Face verification stays locked until Bluetooth verification is
                successful. This step only updates eligibility and does not mark
                attendance yet.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-zinc-400">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function SessionRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-zinc-400">{label}</span>
      <span className={mono ? "font-mono tracking-[0.18em] text-cyan-300" : ""}>
        {value}
      </span>
    </div>
  );
}
