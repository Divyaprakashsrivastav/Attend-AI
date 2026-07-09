"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  User,
} from "lucide-react";

import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { DashboardUserBadge } from "@/components/dashboard/dashboard-user-badge";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

const STUDENT_NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: STUDENT_DASHBOARD_ROUTES.overview,
    icon: LayoutDashboard,
  },
  {
    id: "attendance",
    label: "Attendance",
    href: STUDENT_DASHBOARD_ROUTES.attendance,
    icon: ClipboardList,
  },
  {
    id: "assignments",
    label: "Assignments",
    href: STUDENT_DASHBOARD_ROUTES.assignments,
    icon: FileText,
  },
  {
    id: "profile",
    label: "Profile",
    href: STUDENT_DASHBOARD_ROUTES.profile,
    icon: User,
  },
  {
    id: "settings",
    label: "Settings",
    href: STUDENT_DASHBOARD_ROUTES.settings,
    icon: Settings,
  },
] as const;

interface StudentSidebarProps {
  mobile?: boolean;
  onNavigate?: () => void;
}

export function StudentSidebar({
  mobile = false,
  onNavigate,
}: StudentSidebarProps) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useAppStore();
  const collapsed = !mobile && sidebarCollapsed;

  return (
    <motion.aside
      initial={false}
      animate={{ width: mobile ? 280 : collapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative z-30 flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        mobile ? "w-[280px]" : "hidden md:flex",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "px-4",
        )}
      >
        <Link
          href={STUDENT_DASHBOARD_ROUTES.overview}
          onClick={onNavigate}
          className={cn(collapsed && "justify-center")}
        >
          <Logo showWordmark={!collapsed} />
        </Link>
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="space-y-1">
          {STUDENT_NAV.map((item) => {
            const isActive =
              item.href === STUDENT_DASHBOARD_ROUTES.overview
                ? pathname === STUDENT_DASHBOARD_ROUTES.overview
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            const linkContent = (
              <Link
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                  isActive
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                  collapsed && "justify-center px-2",
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="student-sidebar-active"
                    className="absolute inset-0 -z-10 rounded-xl bg-sidebar-accent"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex size-5 shrink-0 items-center justify-center">
                  <Icon className="size-4" />
                </span>
                {!collapsed && (
                  <span className="relative z-10 flex-1 truncate">
                    {item.label}
                  </span>
                )}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }

            return <div key={item.id}>{linkContent}</div>;
          })}
        </nav>
      </ScrollArea>

      <div className="border-t border-sidebar-border p-3">
        <div className={cn("mb-3", collapsed && "flex justify-center")}>
          <DashboardUserBadge showDetails={!collapsed} />
        </div>

        {!mobile && (
          <Button
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            className={cn("w-full", collapsed && "size-9")}
            onClick={toggleSidebarCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <>
                <ChevronLeft className="size-4" />
                <span className="ml-2">Collapse</span>
              </>
            )}
          </Button>
        )}
      </div>
    </motion.aside>
  );
}

export function StudentMobileSidebar() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useAppStore();

  return (
    <AnimatePresence>
      {mobileSidebarOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 z-50 md:hidden"
          >
            <StudentSidebar
              mobile
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
