"use client";

import Link from "next/link";
import { Mail, Hash, ArrowRight } from "lucide-react";

import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";

export function StudentProfileSummary() {
  const { profile, isLoading } = useUserProfile();

  if (isLoading) {
    return <UserProfileSkeleton />;
  }

  if (!profile) {
    return (
      <DataEmptyState
        title="Profile unavailable"
        description="Sign in again to load your student profile."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar className="size-14 border-2 border-cyan-500/30">
          {profile.avatarUrl ? (
            <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />
          ) : null}
          <AvatarFallback className="bg-gradient-to-br from-cyan-500/30 to-violet-500/30 text-lg font-semibold text-cyan-300">
            {profile.initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{profile.fullName}</p>
          <p className="text-sm text-muted-foreground">
            {profile.institutionName}
          </p>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Mail className="size-3" />
              {profile.email}
            </span>
            {profile.rollNumber ? (
              <span className="flex items-center gap-1">
                <Hash className="size-3" />
                {profile.rollNumber}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <DataEmptyState
        title="No class attendance yet"
        description="Your per-class attendance summary will appear here once you are enrolled in classes."
        className="py-6"
      />

      <Button variant="outline" size="sm" className="w-full" asChild>
        <Link href={STUDENT_DASHBOARD_ROUTES.profile}>
          View full profile
          <ArrowRight className="ml-2 size-4" />
        </Link>
      </Button>
    </div>
  );
}
