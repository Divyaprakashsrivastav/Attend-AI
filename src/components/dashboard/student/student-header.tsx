"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Settings, User } from "lucide-react";

import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useAuth } from "@/providers/auth-provider";
import { useAppStore } from "@/stores/app-store";

const PAGE_TITLES: Record<string, string> = {
  [STUDENT_DASHBOARD_ROUTES.overview]: "Student Dashboard",
  [STUDENT_DASHBOARD_ROUTES.attendance]: "Attendance",
  [STUDENT_DASHBOARD_ROUTES.assignments]: "Assignments",
  [STUDENT_DASHBOARD_ROUTES.profile]: "Profile",
  [STUDENT_DASHBOARD_ROUTES.settings]: "Settings",
};

function getPageTitle(pathname: string) {
  if (pathname === STUDENT_DASHBOARD_ROUTES.overview) {
    return PAGE_TITLES[STUDENT_DASHBOARD_ROUTES.overview];
  }
  const match = Object.entries(PAGE_TITLES).find(
    ([path]) =>
      path !== STUDENT_DASHBOARD_ROUTES.overview && pathname.startsWith(path),
  );
  return match?.[1] ?? "Student Dashboard";
}

export function StudentHeader() {
  const pathname = usePathname();
  const { toggleMobileSidebar } = useAppStore();
  const { profile, isLoading } = useUserProfile();
  const { logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-xl">
      <Button
        variant="ghost"
        size="icon"
        className="size-9 md:hidden"
        onClick={toggleMobileSidebar}
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </Button>

      <div className="hidden min-w-0 md:block">
        <h1 className="truncate text-lg font-semibold text-foreground dark:text-white">
          {getPageTitle(pathname)}
        </h1>
      </div>

      <div className="flex flex-1 items-center justify-end gap-1">
        <NotificationBell />

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="relative size-9 rounded-full p-0"
            >
              <Avatar className="size-9">
                {profile?.avatarUrl ? (
                  <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />
                ) : null}
                <AvatarFallback className="bg-cyan-500/20 text-cyan-300">
                  {isLoading || !profile ? "…" : profile.initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              {isLoading || !profile ? (
                <UserProfileSkeleton compact />
              ) : (
                <div className="flex flex-col gap-1">
                  <span>{profile.fullName}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {profile.email}
                  </span>
                </div>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={STUDENT_DASHBOARD_ROUTES.profile}>
                <User className="size-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={STUDENT_DASHBOARD_ROUTES.settings}>
                <Settings className="size-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => void logout()}
              className="text-destructive"
            >
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
