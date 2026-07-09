"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ScanFace,
  Smartphone,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { useAuth } from "@/providers/auth-provider";
import { useStudentFaceStatus } from "@/hooks/use-student-face-status";

function formatRegisteredDate(value: string | null | undefined) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function StudentOnboardingStatus() {
  const { user } = useAuth();
  const faceStatusQuery = useStudentFaceStatus(
    Boolean(user && user.primary_role === "student"),
  );

  if (!user || user.primary_role !== "student") {
    return null;
  }

  const faceRegistered =
    faceStatusQuery.data?.face_registered ?? user.face_registered === true;
  const registeredDate = formatRegisteredDate(
    faceStatusQuery.data?.registered_at,
  );

  const items = [
    {
      label: "Profile completed",
      done: user.profile_completed === true,
    },
    {
      label: "Device registered",
      done: user.device_registered === true,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            "flex items-center gap-3 rounded-xl border p-3",
            item.done
              ? "border-emerald-500/30 bg-emerald-500/5"
              : "border-white/10 bg-white/[0.03]",
          )}
        >
          {item.done ? (
            <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />
          ) : (
            <Smartphone className="size-5 shrink-0 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-xs text-muted-foreground">
              {item.done ? "Completed" : "Not yet"}
            </p>
          </div>
        </div>
      ))}

      <div
        className={cn(
          "rounded-xl border p-4",
          faceRegistered
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-amber-500/30 bg-amber-500/5",
        )}
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              faceRegistered ? "bg-emerald-500/10" : "bg-amber-500/10",
            )}
          >
            {faceRegistered ? (
              <CheckCircle2 className="size-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="size-5 text-amber-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {faceRegistered
                ? "Face Registered"
                : "Face Registration Required"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {faceRegistered
                ? registeredDate
                  ? `Registered on: ${registeredDate}`
                  : "Registration completed"
                : "Register your face before face-based attendance can be used."}
            </p>
            {!faceRegistered ? (
              <Button asChild size="sm" className="mt-3">
                <Link href={STUDENT_DASHBOARD_ROUTES.faceRegistration}>
                  <ScanFace className="mr-2 size-4" />
                  Register Face
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
