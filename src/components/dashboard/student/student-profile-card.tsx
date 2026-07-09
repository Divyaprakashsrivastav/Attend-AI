"use client";

import { GraduationCap, Mail, Hash, Building2, BookOpen } from "lucide-react";

import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { GlassCard } from "@/components/common/glass-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useUserProfile } from "@/hooks/use-user-profile";

export function StudentProfileCard() {
  const { profile, isLoading } = useUserProfile();

  if (isLoading) {
    return <UserProfileSkeleton />;
  }

  if (!profile) {
    return (
      <DataEmptyState
        title="Profile unavailable"
        description="We could not load your profile. Try signing in again."
      />
    );
  }

  const detailItems = [
    { icon: Mail, label: "Email", value: profile.email },
    profile.rollNumber
      ? { icon: Hash, label: "Roll number", value: profile.rollNumber }
      : null,
    {
      icon: Building2,
      label: "Institution",
      value: profile.institutionName,
    },
    profile.semester
      ? {
          icon: BookOpen,
          label: "Semester",
          value: `Semester ${profile.semester}${profile.section ? ` · Section ${profile.section}` : ""}`,
        }
      : null,
  ].filter(Boolean) as Array<{
    icon: typeof Mail;
    label: string;
    value: string;
  }>;

  return (
    <div className="space-y-6">
      <GlassCard variant="dashboard" className="overflow-hidden">
        <div className="relative h-24 overflow-hidden bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20" />
        <div className="relative z-10 px-5 pb-5">
          <div className="-mt-10 mb-4 flex items-end gap-4">
            <Avatar className="size-20 border-4 border-background">
              {profile.avatarUrl ? (
                <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />
              ) : null}
              <AvatarFallback className="bg-gradient-to-br from-cyan-500/30 to-violet-500/30 text-2xl font-semibold text-cyan-300">
                {profile.initials}
              </AvatarFallback>
            </Avatar>
            <div className="mb-1 flex-1">
              <h3 className="text-lg font-bold text-foreground dark:text-white">
                {profile.fullName}
              </h3>
              <p className="dashboard-muted text-sm">
                {profile.institutionName}
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
            >
              {profile.roleLabel}
            </Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {detailItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-white/5">
                  <item.icon className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="truncate text-sm font-medium">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <GraduationCap className="size-4 text-cyan-400" />
          Class Attendance
        </h4>
        <DataEmptyState
          title="No attendance records"
          description="Attendance by class will show up here after your first session."
        />
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold">Assignments</h4>
        <DataEmptyState
          title="No assignments"
          description="Assignments from your instructors will appear here."
        />
      </div>
    </div>
  );
}
