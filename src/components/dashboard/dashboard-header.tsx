"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Settings, User } from "lucide-react";

import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";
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
import { DASHBOARD_NAV_ITEMS, DASHBOARD_ROUTES } from "@/constants/dashboard";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useAuth } from "@/providers/auth-provider";
import { useAppStore } from "@/stores/app-store";
import { UserProfileSkeleton } from "@/components/dashboard/user-profile-skeleton";
import { DashboardSearch } from "./dashboard-search";

interface DashboardHeaderProps {
  title?: string;
}

function getPageTitle(pathname: string) {
  const item = DASHBOARD_NAV_ITEMS.find((nav) =>
    nav.href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname.startsWith(nav.href),
  );
  return item?.label ?? "Dashboard";
}

export function DashboardHeader({ title }: DashboardHeaderProps) {
  const pathname = usePathname();
  const pageTitle = title ?? getPageTitle(pathname);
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
          {pageTitle}
        </h1>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2 md:justify-between">
        <div className="hidden flex-1 md:flex md:max-w-md lg:max-w-lg">
          <DashboardSearch />
        </div>

        <div className="flex items-center gap-1">
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={() => {
                const event = new KeyboardEvent("keydown", {
                  key: "k",
                  metaKey: true,
                  bubbles: true,
                });
                document.dispatchEvent(event);
              }}
              aria-label="Search"
            >
              <SearchIcon />
            </Button>
          </div>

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
                    <AvatarImage
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                    />
                  ) : null}
                  <AvatarFallback className="bg-violet-500/20 text-violet-300">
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
                <Link href={DASHBOARD_ROUTES.settings}>
                  <User className="size-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={DASHBOARD_ROUTES.settings}>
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
      </div>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
