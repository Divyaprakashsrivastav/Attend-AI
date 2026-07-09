"use client";

import { DashboardHeader } from "./dashboard-header";
import { DashboardMobileSidebar, DashboardSidebar } from "./dashboard-sidebar";
import { DashboardBackground } from "./dashboard-background";
import { StoreHydration } from "./store-hydration";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  children: React.ReactNode;
  title?: string;
}

export function DashboardShell({ children, title }: DashboardShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <StoreHydration />
      <DashboardSidebar />
      <DashboardMobileSidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader title={title} />
        <main
          className={cn(
            "relative flex-1 overflow-y-auto",
            "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10",
          )}
        >
          <DashboardBackground />
          <div className="relative z-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
