"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Fingerprint,
  GraduationCap,
  Loader2,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardBackground } from "@/components/dashboard/dashboard-background";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROUTES } from "@/constants/routes";
import {
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_SEMESTERS,
} from "@/constants/students";
import { studentApi } from "@/lib/api/student";
import {
  collectDeviceInfo,
  readImageAsDataUrl,
} from "@/lib/device/fingerprint";
import { getUserInitials } from "@/lib/auth/user-display";
import { useAuth } from "@/providers/auth-provider";
import { useAuthStore } from "@/stores/auth-store";
import type { StudentProfile } from "@/types/student-profile";

const STEPS = [
  { id: 1, title: "Welcome", icon: Sparkles },
  { id: 2, title: "Personal", icon: User },
  { id: 3, title: "Academic", icon: BookOpen },
  { id: 4, title: "Device", icon: Fingerprint },
  { id: 5, title: "Face", icon: Camera },
  { id: 6, title: "Complete", icon: CheckCircle2 },
] as const;

export function OnboardingWizard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [phone, setPhone] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [section, setSection] = useState("");
  const [batch, setBatch] = useState("");
  const [deviceInfo, setDeviceInfo] = useState<Awaited<
    ReturnType<typeof collectDeviceInfo>
  > | null>(null);
  const [deviceRegistered, setDeviceRegistered] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const profileQuery = useQuery({
    queryKey: ["student", "profile"],
    queryFn: studentApi.getProfile,
    staleTime: 0,
  });

  const profile = profileQuery.data;

  useEffect(() => {
    if (!profile) return;
    setPhone(profile.phone ?? "");
    setEmergencyName(profile.emergency_contact_name ?? "");
    setEmergencyPhone(profile.emergency_contact_phone ?? "");
    setAvatarPreview(profile.avatar_url);
    setDepartment(profile.department ?? "");
    setSemester(profile.semester ? String(profile.semester) : "");
    setSection(profile.section ?? "");
    setBatch(profile.batch ?? "");
    setDeviceRegistered(profile.device_registered);
  }, [profile]);

  useEffect(() => {
    if (step === 4 && !deviceInfo) {
      void collectDeviceInfo().then(setDeviceInfo);
    }
  }, [step, deviceInfo]);

  useEffect(() => {
    if (step !== 5 || !videoRef.current) return;

    let stream: MediaStream | null = null;
    void navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" } })
      .then((media) => {
        stream = media;
        if (videoRef.current) {
          videoRef.current.srcObject = media;
        }
      })
      .catch(() => {
        // Camera optional for placeholder step
      });

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [step]);

  const progress = useMemo(() => (step / STEPS.length) * 100, [step]);

  const updateUserInStore = useCallback(
    (nextProfile: StudentProfile) => {
      const current = useAuthStore.getState().user;
      if (!current) return;
      useAuthStore.setState({
        user: {
          ...current,
          phone: nextProfile.phone,
          avatar_url: nextProfile.avatar_url,
          department: nextProfile.department,
          semester: nextProfile.semester,
          section: nextProfile.section,
          batch: nextProfile.batch,
          onboarding_completed: nextProfile.onboarding_completed,
          profile_completed: nextProfile.profile_completed,
          face_registered: nextProfile.face_registered,
          device_registered: nextProfile.device_registered,
        },
      });
      queryClient.setQueryData(["auth", "me"], {
        ...current,
        phone: nextProfile.phone,
        avatar_url: nextProfile.avatar_url,
        department: nextProfile.department,
        semester: nextProfile.semester,
        section: nextProfile.section,
        batch: nextProfile.batch,
        onboarding_completed: nextProfile.onboarding_completed,
        profile_completed: nextProfile.profile_completed,
        face_registered: nextProfile.face_registered,
        device_registered: nextProfile.device_registered,
      });
    },
    [queryClient],
  );

  const completeMutation = useMutation({
    mutationFn: studentApi.completeOnboarding,
    onSuccess: (data) => {
      updateUserInStore(data.profile);
      queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      toast.success("Welcome to AttendAI!");
      router.replace(ROUTES.studentDashboard);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Could not complete onboarding");
    },
  });

  const handlePhotoChange = async (file: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setAvatarPreview(dataUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Invalid photo");
    }
  };

  const savePersonalStep = async () => {
    if (!phone.trim() || !emergencyName.trim() || !emergencyPhone.trim()) {
      toast.error("Please fill in phone and emergency contact details");
      return false;
    }
    setSaving(true);
    try {
      const updated = await studentApi.updateProfile({
        phone: phone.trim(),
        emergency_contact_name: emergencyName.trim(),
        emergency_contact_phone: emergencyPhone.trim(),
        avatar_url: avatarPreview,
      });
      updateUserInStore(updated);
      queryClient.setQueryData(["student", "profile"], updated);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveAcademicStep = async () => {
    if (!department || !semester || !section || !batch.trim()) {
      toast.error("Please complete all academic fields");
      return false;
    }
    setSaving(true);
    try {
      const updated = await studentApi.updateProfile({
        department,
        semester: Number(semester),
        section,
        batch: batch.trim(),
      });
      updateUserInStore(updated);
      queryClient.setQueryData(["student", "profile"], updated);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveDeviceStep = async () => {
    if (!deviceInfo) {
      toast.error("Detecting device — please wait a moment");
      return false;
    }
    setSaving(true);
    try {
      const updated = await studentApi.registerDevice({
        fingerprint: deviceInfo.fingerprint,
        browser: deviceInfo.browser,
        platform: deviceInfo.platform,
        user_agent: deviceInfo.userAgent,
      });
      setDeviceRegistered(true);
      updateUserInStore(updated);
      queryClient.setQueryData(["student", "profile"], updated);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Device registration failed",
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveFaceStep = async () => {
    setSaving(true);
    try {
      const updated = await studentApi.updateProfile({
        face_registered: false,
      });
      updateUserInStore(updated);
      queryClient.setQueryData(["student", "profile"], updated);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const goNext = async () => {
    if (step === 2) {
      const ok = await savePersonalStep();
      if (!ok) return;
    }
    if (step === 3) {
      const ok = await saveAcademicStep();
      if (!ok) return;
    }
    if (step === 4) {
      if (!deviceRegistered) {
        const ok = await saveDeviceStep();
        if (!ok) return;
      }
    }
    if (step === 5) {
      const ok = await saveFaceStep();
      if (!ok) return;
    }
    if (step === 6) {
      completeMutation.mutate();
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length));
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 1));

  if (profileQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const initials = user
    ? getUserInitials(user.first_name, user.last_name)
    : "?";

  return (
    <div className="relative min-h-screen overflow-hidden">
      <DashboardBackground />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 md:py-12">
        <div className="mb-8 space-y-4">
          <div className="flex items-center gap-2 text-cyan-400">
            <GraduationCap className="size-5" />
            <span className="text-sm font-medium">Student onboarding</span>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between gap-2">
            {STEPS.map((item) => {
              const Icon = item.icon;
              const active = item.id === step;
              const done = item.id < step;
              return (
                <div
                  key={item.id}
                  className={`flex flex-1 flex-col items-center gap-1 text-center ${
                    active
                      ? "text-cyan-300"
                      : done
                        ? "text-emerald-400"
                        : "text-muted-foreground"
                  }`}
                >
                  <div
                    className={`flex size-8 items-center justify-center rounded-full border ${
                      active
                        ? "border-cyan-500/50 bg-cyan-500/10"
                        : done
                          ? "border-emerald-500/40 bg-emerald-500/10"
                          : "border-white/10 bg-white/5"
                    }`}
                  >
                    <Icon className="size-4" />
                  </div>
                  <span className="hidden text-[10px] sm:block">
                    {item.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <motion.div
          layout
          className="flex flex-1 flex-col rounded-3xl border border-white/10 bg-zinc-950/80 p-6 shadow-2xl backdrop-blur-xl md:p-10"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
              className="flex flex-1 flex-col"
            >
              {step === 1 && (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <div className="mb-6 flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20">
                    <Sparkles className="size-10 text-cyan-300" />
                  </div>
                  <h1 className="text-2xl font-bold md:text-3xl">
                    Welcome to AttendAI
                    {user ? `, ${user.first_name}` : ""}
                  </h1>
                  <p className="mt-3 max-w-md text-muted-foreground">
                    Let&apos;s set up your student profile, register your
                    device, and prepare for secure attendance check-ins at{" "}
                    <span className="text-foreground">
                      {user?.institution_name ?? "your institution"}
                    </span>
                    .
                  </p>
                  <p className="mt-6 text-sm text-muted-foreground">
                    This takes about 3 minutes. You only need to do it once.
                  </p>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Personal information
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Add a photo and emergency contact details.
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <Avatar className="size-20 border-2 border-white/10">
                      {avatarPreview ? (
                        <AvatarImage src={avatarPreview} alt="Profile" />
                      ) : null}
                      <AvatarFallback className="bg-cyan-500/10 text-lg">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handlePhotoChange(e.target.files?.[0] ?? null)
                        }
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Upload photo
                      </Button>
                      <p className="mt-1 text-xs text-muted-foreground">
                        JPG or PNG, max 350 KB
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="phone">Phone number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="phone"
                          className="pl-9"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 555 0100"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergency-name">
                        Emergency contact name
                      </Label>
                      <Input
                        id="emergency-name"
                        value={emergencyName}
                        onChange={(e) => setEmergencyName(e.target.value)}
                        placeholder="Parent or guardian"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergency-phone">
                        Emergency contact phone
                      </Label>
                      <Input
                        id="emergency-phone"
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                        placeholder="+1 555 0199"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Academic information
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Tell us about your program and cohort.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Department</Label>
                      <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          {STUDENT_DEPARTMENTS.map((dept) => (
                            <SelectItem key={dept} value={dept}>
                              {dept}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Semester</Label>
                      <Select value={semester} onValueChange={setSemester}>
                        <SelectTrigger>
                          <SelectValue placeholder="Semester" />
                        </SelectTrigger>
                        <SelectContent>
                          {STUDENT_SEMESTERS.map((sem) => (
                            <SelectItem key={sem} value={String(sem)}>
                              Semester {sem}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Section</Label>
                      <Select value={section} onValueChange={setSection}>
                        <SelectTrigger>
                          <SelectValue placeholder="Section" />
                        </SelectTrigger>
                        <SelectContent>
                          {STUDENT_SECTIONS.map((sec) => (
                            <SelectItem key={sec} value={sec}>
                              Section {sec}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="batch">Batch</Label>
                      <Input
                        id="batch"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        placeholder="e.g. 2024–2028"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Device registration
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      We register this browser for secure attendance
                      verification.
                    </p>
                  </div>
                  {deviceInfo ? (
                    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <InfoRow label="Browser" value={deviceInfo.browser} />
                      <InfoRow label="Platform" value={deviceInfo.platform} />
                      <InfoRow
                        label="Fingerprint"
                        value={`${deviceInfo.fingerprint.slice(0, 16)}…`}
                      />
                      {deviceRegistered ? (
                        <p className="flex items-center gap-2 text-sm text-emerald-400">
                          <CheckCircle2 className="size-4" />
                          Device registered successfully
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Detecting your device…
                    </div>
                  )}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold">Face registration</h2>
                    <p className="text-sm text-muted-foreground">
                      Preview your camera — AI face enrollment is coming soon.
                    </p>
                  </div>
                  <div className="relative aspect-video overflow-hidden rounded-2xl border border-dashed border-white/20 bg-black/40">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-6 text-center">
                      <div>
                        <Camera className="mx-auto mb-3 size-10 text-cyan-300" />
                        <p className="text-lg font-semibold">
                          AI Face Registration Coming Soon
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          You can continue — face verification will be enabled
                          in a future update.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-emerald-500/15">
                    <CheckCircle2 className="size-10 text-emerald-400" />
                  </div>
                  <h2 className="text-2xl font-bold">You&apos;re all set!</h2>
                  <p className="mt-3 max-w-md text-muted-foreground">
                    Your profile and device are registered. Face enrollment will
                    be available soon — you can start using your student
                    dashboard now.
                  </p>
                  <ul className="mt-6 space-y-2 text-left text-sm">
                    <StatusLine done label="Profile completed" />
                    <StatusLine
                      done={deviceRegistered}
                      label="Device registered"
                    />
                    <StatusLine
                      done={false}
                      label="Face registration pending"
                    />
                  </ul>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/10 pt-6">
            <Button
              type="button"
              variant="ghost"
              onClick={goBack}
              disabled={step === 1 || saving || completeMutation.isPending}
            >
              <ArrowLeft className="mr-2 size-4" />
              Back
            </Button>
            <Button
              type="button"
              onClick={() => void goNext()}
              disabled={saving || completeMutation.isPending}
              className="bg-gradient-to-r from-cyan-500 to-violet-500 text-white hover:opacity-90"
            >
              {saving || completeMutation.isPending ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              {step === 6 ? "Go to dashboard" : "Continue"}
              {step < 6 ? <ArrowRight className="ml-2 size-4" /> : null}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function StatusLine({ done, label }: { done: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-2 ${done ? "text-emerald-400" : "text-amber-400"}`}
    >
      <CheckCircle2 className="size-4" />
      {label}
    </li>
  );
}
