"use client";

import { DashboardBackground } from "@/components/dashboard/dashboard-background";
import { StoreHydration } from "@/components/dashboard/store-hydration";
import { StudentHeader } from "./student-header";
import { StudentMobileSidebar, StudentSidebar } from "./student-sidebar";
import { cn } from "@/lib/utils";

interface StudentShellProps {
  children: React.ReactNode;
}

export function StudentShell({ children }: StudentShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <StoreHydration />
      <StudentSidebar />
      <StudentMobileSidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <StudentHeader />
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
