"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { useUserProfile } from "@/hooks/use-user-profile";
import { cn } from "@/lib/utils";

interface DashboardUserBadgeProps {
  showDetails?: boolean;
  className?: string;
}

export function DashboardUserBadge({
  showDetails = true,
  className,
}: DashboardUserBadgeProps) {
  const { profile, isLoading } = useUserProfile();

  if (isLoading || !profile) {
    return <UserProfileSkeleton compact={!showDetails} />;
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Avatar className="size-9 shrink-0">
        {profile.avatarUrl ? (
          <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />
        ) : null}
        <AvatarFallback className="bg-violet-500/20 text-violet-300">
          {profile.initials}
        </AvatarFallback>
      </Avatar>
      {showDetails ? (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{profile.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {profile.roleLabel}
          </p>
        </div>
      ) : null}
    </div>
  );
}
