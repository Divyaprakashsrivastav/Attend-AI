"use client";

import Link from "next/link";
import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  ScanFace,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import {
  REQUIRED_FACE_ANGLES,
  useStudentFaceRegistration,
} from "@/hooks/use-student-face-registration";
import { useStudentFaceStatus } from "@/hooks/use-student-face-status";

function statusTone(state: string) {
  switch (state) {
    case "ready":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "multiple_faces":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    default:
      return "border-cyan-500/30 bg-cyan-500/10 text-cyan-300";
  }
}

function formatRegisteredDate(value: string | null | undefined) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function StudentFaceRegistrationPage() {
  const face = useStudentFaceRegistration();
  const faceStatusQuery = useStudentFaceStatus(Boolean(face.user));
  const registeredDate = formatRegisteredDate(
    face.completed?.status.registered_at ?? faceStatusQuery.data?.registered_at,
  );
  const isRegistered = Boolean(
    faceStatusQuery.data?.face_registered || face.completed,
  );

  useEffect(() => {
    if (isRegistered) {
      return;
    }
    void face.startCamera();
  }, [face.startCamera, isRegistered]);

  if (faceStatusQuery.isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-muted-foreground backdrop-blur-xl">
          <Loader2 className="size-4 animate-spin text-cyan-300" />
          Loading face registration...
        </div>
      </div>
    );
  }

  if (isRegistered) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="mx-auto w-full max-w-3xl rounded-[2rem] border border-emerald-500/20 bg-zinc-950/85 p-8 shadow-[0_32px_120px_rgba(16,185,129,0.14)] backdrop-blur-2xl">
          <div className="flex items-start gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-3xl border border-emerald-500/20 bg-emerald-500/10">
              <CheckCircle2 className="size-8 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-white">
                Face Registered
              </h1>
              <p className="mt-3 text-sm leading-6 text-zinc-300">
                Your face registration is complete and ready for future
                attendance verification.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-sm text-zinc-300">
            {registeredDate
              ? `Registered on: ${registeredDate}`
              : "Registration completed successfully."}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={STUDENT_DASHBOARD_ROUTES.overview}>
                Return to dashboard
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-[2rem] border border-cyan-500/20 bg-zinc-950/85 shadow-[0_32px_120px_rgba(34,211,238,0.16)] backdrop-blur-2xl">
        <div className="border-b border-white/10 p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Badge
                  variant="outline"
                  className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                >
                  <ScanFace className="mr-1 size-3.5" />
                  Face Registration
                </Badge>
                <Badge
                  variant="outline"
                  className={statusTone(face.detection?.state ?? "no_face")}
                >
                  {face.cameraState === "permission_denied"
                    ? "Camera Permission Denied"
                    : face.detection?.state === "ready"
                      ? "Exactly One Face Detected"
                      : face.detection?.state === "multiple_faces"
                        ? "Multiple Faces Detected"
                        : "Waiting For Face"}
                </Badge>
              </div>

              <h1 className="text-3xl font-semibold text-white">
                Face Registration
              </h1>
              <p className="mt-3 text-sm leading-6 text-zinc-300">
                Register your face before attendance can use face verification.
                Capture all required angles with exactly one face visible.
              </p>
            </div>

            <motion.div
              animate={
                face.isSubmitting ? { scale: [1, 1.05, 1] } : { scale: 1 }
              }
              transition={
                face.isSubmitting
                  ? { duration: 1.2, repeat: Infinity }
                  : { duration: 0.25 }
              }
              className="mx-auto flex size-28 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10 lg:mx-0"
            >
              <Camera className="size-12 text-cyan-300" />
            </motion.div>
          </div>
        </div>

        <div className="grid gap-6 p-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-zinc-400">
                    Live Camera Preview
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">
                    {face.currentAngle
                      ? face.currentAngle.label
                      : "Ready to register"}
                  </h2>
                  <p className="mt-2 text-sm text-zinc-300">
                    {face.currentAngle?.hint ??
                      "All angles are captured. Complete registration to save your face."}
                  </p>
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
                    <div className="h-[70%] w-[60%] rounded-[2rem] border border-dashed border-white/30 shadow-[0_0_0_9999px_rgba(0,0,0,0.18)]" />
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
                    <p className="mt-2 text-lg font-semibold text-white">
                      {face.cameraState === "permission_denied"
                        ? "Camera Permission Denied"
                        : face.detection?.state === "ready"
                          ? "Exactly one face detected"
                          : face.detection?.state === "multiple_faces"
                            ? "More than one face detected"
                            : "No face detected"}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={statusTone(face.detection?.state ?? "no_face")}
                  >
                    {face.detection?.faceCount ?? 0} face(s)
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-zinc-300">
                  {face.cameraState === "permission_denied"
                    ? "Camera permission is required to register your face."
                    : (face.detection?.message ?? face.cameraMessage)}
                </p>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-zinc-400">
                    <span>Capture Progress</span>
                    <span>{face.progress}%</span>
                  </div>
                  <Progress value={face.progress} className="h-2 bg-white/10" />
                </div>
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

                {face.currentAngle ? (
                  <Button
                    className="h-14 min-w-52 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-500 text-base font-semibold text-white shadow-[0_18px_50px_rgba(34,211,238,0.22)] hover:from-cyan-400 hover:to-violet-400"
                    onClick={() => face.captureCurrentAngle()}
                    disabled={
                      face.cameraState !== "ready" ||
                      face.detection?.state !== "ready" ||
                      face.isSubmitting
                    }
                  >
                    Capture {face.currentAngle.label}
                  </Button>
                ) : (
                  <Button
                    className="h-14 min-w-52 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-base font-semibold text-white shadow-[0_18px_50px_rgba(16,185,129,0.22)] hover:from-emerald-400 hover:to-cyan-400"
                    onClick={() => void face.submitRegistration()}
                    disabled={face.isSubmitting}
                  >
                    {face.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 size-5 animate-spin" />
                        Registering Face
                      </>
                    ) : (
                      "Complete Registration"
                    )}
                  </Button>
                )}

                {face.captures.length > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => face.resetRegistration()}
                  >
                    Start Over
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
                Capture Checklist
              </p>
              <div className="mt-4 space-y-3">
                {REQUIRED_FACE_ANGLES.map((angle, index) => {
                  const capture = face.captures.find(
                    (item) => item.angle === angle.id,
                  );
                  const active = face.currentAngle?.id === angle.id;
                  return (
                    <div
                      key={angle.id}
                      className={`rounded-2xl border p-3 ${
                        capture
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : active
                            ? "border-cyan-500/30 bg-cyan-500/5"
                            : "border-white/10 bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-2xl ${
                            capture
                              ? "bg-emerald-500/10"
                              : active
                                ? "bg-cyan-500/10"
                                : "bg-white/5"
                          }`}
                        >
                          {capture ? (
                            <CheckCircle2 className="size-4 text-emerald-300" />
                          ) : (
                            <span className="text-sm font-semibold text-zinc-300">
                              {index + 1}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white">
                            {angle.label}
                          </p>
                          <p className="mt-1 text-sm text-zinc-400">
                            {capture ? "Captured" : angle.hint}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-zinc-400">
                Captured Angles
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {face.captures.length ? (
                  face.captures.map((capture) => (
                    <div
                      key={capture.angle}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
                    >
                      <img
                        src={capture.previewUrl}
                        alt={`Capture ${capture.angle}`}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="p-3 text-sm text-zinc-300">
                        {REQUIRED_FACE_ANGLES.find(
                          (item) => item.id === capture.angle,
                        )?.label ?? capture.angle}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 rounded-2xl border border-dashed border-white/10 p-4 text-sm text-zinc-400">
                    Capture previews will appear here as you complete each
                    angle.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-zinc-300">
              Registration is rejected if no face is visible, more than one face
              appears, or camera permission is denied.
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href={STUDENT_DASHBOARD_ROUTES.overview}>
                  Return to dashboard
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {face.cameraState === "permission_denied" ? (
        <div className="mx-auto flex w-full max-w-4xl items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-300" />
          <p>
            Camera permission denied. Allow camera access in your browser and
            try again to complete face registration.
          </p>
        </div>
      ) : null}
    </div>
  );
}
