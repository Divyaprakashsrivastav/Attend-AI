"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bluetooth,
  Camera,
  CheckCircle2,
  Clock3,
  Loader2,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AUTH_ROUTES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { useSessionFaceVerification } from "@/hooks/use-session-face-verification";
import { bluetoothAttendanceApi } from "@/lib/api/bluetooth-attendance";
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

function statusTone(status: string) {
  switch (status) {
    case "VERIFICATION_SUCCESS":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "FACE_DETECTED":
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
    case "MULTIPLE_FACES_DETECTED":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "FACE_MISMATCH":
      return "border-rose-500/30 bg-rose-500/10 text-rose-300";
    case "LIGHTING_TOO_DARK":
    case "MOVE_CLOSER":
    case "LOW_CONFIDENCE":
      return "border-violet-500/30 bg-violet-500/10 text-violet-300";
    default:
      return "border-white/10 bg-white/[0.05] text-zinc-200";
  }
}

function statusLabel(status: string, cameraState: string) {
  if (cameraState === "permission_denied") return "Camera Permission Denied";
  if (cameraState === "requesting_permission") return "Requesting Permission";
  if (cameraState === "starting") return "Starting Camera";
  switch (status) {
    case "FACE_DETECTED":
      return "Face Detected";
    case "FACE_NOT_FOUND":
      return "Face Not Found";
    case "MOVE_CLOSER":
      return "Move Closer";
    case "LIGHTING_TOO_DARK":
      return "Lighting Too Dark";
    case "MULTIPLE_FACES_DETECTED":
      return "Multiple Faces Detected";
    case "LOW_CONFIDENCE":
      return "Move Closer";
    case "FACE_MISMATCH":
      return "Face Mismatch";
    case "VERIFICATION_SUCCESS":
      return "Verification Success";
    default:
      return "Face Detection";
  }
}

export default function SessionFaceHandoffPage() {
  const params = useParams<{ sessionCode: string }>();
  const router = useRouter();
  const { isAuthenticated, isHydrated, isLoading, user } = useAuth();
  const accessToken = useAuthStore((state) => state.accessToken);
  const sessionCode = params.sessionCode;
  const returnPath = `/session/${sessionCode}/face`;
  const hasCredential =
    Boolean(accessToken) || Boolean(getAccessTokenFromCookie());

  const sessionQuery = useQuery({
    queryKey: ["attendance", "session-code", sessionCode],
    queryFn: () => attendanceApi.getSessionByCode(sessionCode),
    enabled: Boolean(sessionCode),
    retry: false,
  });

  const bluetoothStatusQuery = useQuery({
    queryKey: [
      "attendance",
      "bluetooth",
      "verification-status",
      sessionQuery.data?.session.id,
    ],
    queryFn: () =>
      bluetoothAttendanceApi.getVerificationStatus(
        sessionQuery.data!.session.id,
      ),
    enabled:
      Boolean(sessionQuery.data?.session.id) &&
      isAuthenticated &&
      Boolean(user?.roles.includes("student")),
    retry: false,
  });

  const face = useSessionFaceVerification(
    sessionQuery.data?.session.id ?? null,
  );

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
    if (
      !sessionQuery.data?.session.id ||
      !isAuthenticated ||
      !user?.roles.includes("student") ||
      !bluetoothStatusQuery.data?.bluetooth_verified ||
      statusQuery.data?.joined ||
      face.receipt
    ) {
      return;
    }
    void face.startCamera();
  }, [
    bluetoothStatusQuery.data?.bluetooth_verified,
    face.receipt,
    face.startCamera,
    isAuthenticated,
    sessionQuery.data?.session.id,
    statusQuery.data?.joined,
    user,
  ]);

  if (
    sessionQuery.isLoading ||
    bluetoothStatusQuery.isLoading ||
    statusQuery.isLoading ||
    !isHydrated ||
    (hasCredential && !isAuthenticated)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Preparing face verification...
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

  if (!isAuthenticated || !user?.roles.includes("student")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Student access required"
          message="This face verification step is only available for signed-in student accounts."
        />
      </div>
    );
  }

  if (
    bluetoothStatusQuery.isError ||
    !bluetoothStatusQuery.data?.bluetooth_verified
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Bluetooth verification required"
          message="Complete Bluetooth verification successfully before continuing to face verification."
          action={
            <Button asChild variant="outline">
              <Link href={`/session/${sessionCode}/bluetooth`}>
                Return to Bluetooth verification
              </Link>
            </Button>
          }
        />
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
  const countdownSeconds = verifiedSession.expires_at
    ? Math.max(
        0,
        Math.floor(
          (new Date(verifiedSession.expires_at).getTime() - Date.now()) / 1000,
        ),
      )
    : verifiedSession.timer.remaining_seconds;

  if (face.receipt) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.2),transparent_30%),#09090b] px-4 py-10 text-white">
        <div className="mx-auto w-full max-w-3xl rounded-[2rem] border border-emerald-500/20 bg-zinc-950/85 p-8 shadow-[0_32px_120px_rgba(16,185,129,0.14)] backdrop-blur-2xl">
          <div className="flex items-start gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-3xl border border-emerald-500/20 bg-emerald-500/10">
              <CheckCircle2 className="size-8 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold">
                Attendance Successfully Marked
              </h1>
              <p className="mt-3 text-sm leading-6 text-zinc-300">
                Your attendance has been verified and recorded for this live
                session.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <ReceiptCard
              label="Subject"
              value={face.receipt.subject_name}
              icon={<ScanFace className="size-4 text-cyan-300" />}
            />
            <ReceiptCard
              label="Teacher"
              value={face.receipt.teacher_name}
              icon={<UserRoundCheck className="size-4 text-cyan-300" />}
            />
            <ReceiptCard
              label="Date"
              value={face.receipt.date}
              icon={<Clock3 className="size-4 text-cyan-300" />}
            />
            <ReceiptCard
              label="Time"
              value={face.receipt.time}
              icon={<Clock3 className="size-4 text-cyan-300" />}
            />
            <ReceiptCard
              label="Session Code"
              value={face.receipt.session_code}
              mono
              icon={<Sparkles className="size-4 text-cyan-300" />}
            />
            <ReceiptCard
              label="Verification"
              value="Bluetooth + Face"
              icon={<ShieldCheck className="size-4 text-cyan-300" />}
            />
          </div>

          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              >
                Bluetooth ✓
              </Badge>
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              >
                Face ✓
              </Badge>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={ROUTES.studentDashboard}>
                Return to student dashboard
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/session/${sessionCode}`}>View session</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (statusQuery.data.joined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.18),transparent_30%),#09090b] px-4">
        <StatusCard
          title="Attendance already submitted"
          message={`Your attendance for ${verifiedSession.subject_name} has already been recorded.`}
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.studentDashboard}>Open student dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const liveStatus = face.detection?.status ?? "FACE_NOT_FOUND";
  const liveMessage = face.detection?.message ?? face.cameraMessage;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.2),transparent_30%),#09090b] px-4 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge
            variant="outline"
            className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
          >
            <Clock3 className="mr-1 size-3.5" />
            {formatDuration(countdownSeconds)} remaining
          </Badge>
          <Button asChild variant="outline">
            <Link href={`/session/${sessionCode}/bluetooth`}>
              Review Bluetooth verification
            </Link>
          </Button>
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
                    <ScanFace className="mr-1 size-3.5" />
                    Face Verification
                  </Badge>
                  <Badge variant="outline" className={statusTone(liveStatus)}>
                    {statusLabel(liveStatus, face.cameraState)}
                  </Badge>
                </div>
                <h1 className="text-3xl font-semibold">Face Verification</h1>
                <p className="mt-3 text-sm leading-6 text-zinc-300">
                  Please position your face inside the frame. Attendance will
                  only be marked after successful verification.
                </p>
              </div>

              <motion.div
                animate={
                  face.isSubmitting ? { scale: [1, 1.04, 1] } : { scale: 1 }
                }
                transition={
                  face.isSubmitting
                    ? { duration: 1.2, repeat: Infinity }
                    : { duration: 0.25 }
                }
                className="mx-auto flex size-28 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10 lg:mx-0"
              >
                <ScanFace className="size-12 text-cyan-300" />
              </motion.div>
            </div>
          </div>

          <div className="grid gap-6 p-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-zinc-400">
                      Live Camera Preview
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold">Verify Face</h2>
                  </div>
                  {(face.cameraState === "requesting_permission" ||
                    face.cameraState === "starting" ||
                    face.isSubmitting) && (
                    <Loader2 className="size-6 animate-spin text-cyan-300" />
                  )}
                </div>

                <div className="relative overflow-hidden rounded-[1.75rem] border border-cyan-500/20 bg-black/60">
                  <div className="aspect-[4/3] w-full">
                    <video
                      ref={face.videoRef}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="relative h-[70%] w-[60%] rounded-[2rem] border border-dashed border-white/30 shadow-[0_0_0_9999px_rgba(0,0,0,0.18)]">
                        {face.frameStyle ? (
                          <motion.div
                            layout
                            className="absolute rounded-[1.5rem] border-2 border-cyan-300 shadow-[0_0_35px_rgba(34,211,238,0.35)]"
                            style={face.frameStyle}
                          />
                        ) : null}
                      </div>
                    </div>
                    {face.cameraState !== "ready" && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 text-center">
                        <Camera className="size-10 text-cyan-300" />
                        <p className="max-w-sm text-sm text-zinc-200">
                          {face.cameraMessage}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
                        Detection Status
                      </p>
                      <p className="mt-2 text-lg font-semibold">
                        {statusLabel(liveStatus, face.cameraState)}
                      </p>
                    </div>
                    <Badge variant="outline" className={statusTone(liveStatus)}>
                      {face.receipt ? "Attendance Marked" : "Live"}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-zinc-300">
                    {liveMessage}
                  </p>
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-zinc-400">
                      <span>Progress</span>
                      <span>{face.progress}%</span>
                    </div>
                    <Progress
                      value={face.progress}
                      className="h-2 bg-white/10"
                    />
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <MetricCard
                    label="Face count"
                    value={String(face.detection?.faceCount ?? 0)}
                  />
                  <MetricCard
                    label="Confidence"
                    value={
                      face.detection?.detectionConfidence !== null &&
                      face.detection?.detectionConfidence !== undefined
                        ? face.detection.detectionConfidence.toFixed(2)
                        : "—"
                    }
                  />
                  <MetricCard
                    label="Brightness"
                    value={
                      face.detection?.brightnessScore !== null &&
                      face.detection?.brightnessScore !== undefined
                        ? face.detection.brightnessScore.toFixed(1)
                        : "—"
                    }
                  />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  {(face.cameraState === "idle" ||
                    face.cameraState === "permission_denied" ||
                    face.cameraState === "error") && (
                    <Button
                      variant="outline"
                      onClick={() => void face.startCamera()}
                    >
                      Allow Camera Access
                    </Button>
                  )}
                  <Button
                    className="h-14 min-w-52 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-500 text-base font-semibold text-white shadow-[0_18px_50px_rgba(34,211,238,0.22)] hover:from-cyan-400 hover:to-violet-400"
                    onClick={() => void face.verifyFace()}
                    disabled={!face.canVerify}
                  >
                    {face.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 size-5 animate-spin" />
                        Verifying Face
                      </>
                    ) : (
                      <>
                        <ScanFace className="mr-2 size-5" />
                        Verify Face
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
                  Progress
                </p>
                <div className="mt-4 space-y-4">
                  <StepRow
                    icon={<Bluetooth className="size-4 text-emerald-300" />}
                    title="Bluetooth"
                    description="Verified"
                    active
                    complete
                  />
                  <StepRow
                    icon={<ScanFace className="size-4 text-cyan-300" />}
                    title="Face Detection"
                    description={statusLabel(liveStatus, face.cameraState)}
                    active
                  />
                  <StepRow
                    icon={<CheckCircle2 className="size-4 text-zinc-400" />}
                    title="Attendance"
                    description="Will be marked after successful face verification"
                  />
                </div>
              </div>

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
                    label="Teacher"
                    value={verifiedSession.teacher_name}
                  />
                  <SessionRow
                    label="Class"
                    value={verifiedSession.class_name}
                  />
                  <SessionRow
                    label="Session Code"
                    value={verifiedSession.session_code}
                    mono
                  />
                  <SessionRow label="Verification" value="Bluetooth + Face" />
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-zinc-300">
                Attendance cannot be marked twice, cannot be marked after
                session expiry, and cannot proceed unless Bluetooth verification
                already succeeded.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function StepRow({
  icon,
  title,
  description,
  active = false,
  complete = false,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  active?: boolean;
  complete?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl border ${
          complete
            ? "border-emerald-500/30 bg-emerald-500/10"
            : active
              ? "border-cyan-500/30 bg-cyan-500/10"
              : "border-white/10 bg-white/[0.03]"
        }`}
      >
        {icon}
      </div>
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-zinc-400">{description}</p>
      </div>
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

function ReceiptCard({
  label,
  value,
  icon,
  mono = false,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-zinc-400">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={`mt-2 text-sm font-semibold ${mono ? "font-mono tracking-[0.18em] text-cyan-300" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}
