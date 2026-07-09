"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bluetooth,
  FileDown,
  ShieldAlert,
  UserPlus,
  ClipboardList,
} from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";
import { QUICK_ACTIONS } from "@/constants/teacher-dashboard";
import { cn } from "@/lib/utils";

const actionIcons = {
  "start-session": Bluetooth,
  "export-report": FileDown,
  "view-alerts": ShieldAlert,
  "manage-students": UserPlus,
  analytics: BarChart3,
  assignments: ClipboardList,
} as const;

const accentStyles = {
  violet: {
    bg: "bg-violet-500/10 group-hover:bg-violet-500/20",
    icon: "text-violet-400",
    border: "hover:border-violet-500/30",
  },
  cyan: {
    bg: "bg-cyan-500/10 group-hover:bg-cyan-500/20",
    icon: "text-cyan-400",
    border: "hover:border-cyan-500/30",
  },
  red: {
    bg: "bg-red-500/10 group-hover:bg-red-500/20",
    icon: "text-red-400",
    border: "hover:border-red-500/30",
  },
  emerald: {
    bg: "bg-emerald-500/10 group-hover:bg-emerald-500/20",
    icon: "text-emerald-400",
    border: "hover:border-emerald-500/30",
  },
  amber: {
    bg: "bg-amber-500/10 group-hover:bg-amber-500/20",
    icon: "text-amber-400",
    border: "hover:border-amber-500/30",
  },
  fuchsia: {
    bg: "bg-fuchsia-500/10 group-hover:bg-fuchsia-500/20",
    icon: "text-fuchsia-400",
    border: "hover:border-fuchsia-500/30",
  },
} as const;

export function QuickActions() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {QUICK_ACTIONS.map((action, index) => {
        const Icon = actionIcons[action.id as keyof typeof actionIcons];
        const accent = accentStyles[action.accent];

        return (
          <motion.div
            key={action.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.3 + index * 0.05,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Link href={action.href}>
              <GlassCard
                hover
                variant="dashboard"
                className={cn(
                  "group flex items-center gap-4 p-4 transition-all",
                  accent.border,
                )}
              >
                <div
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                    accent.bg,
                  )}
                >
                  <Icon className={cn("size-5", accent.icon)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{action.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {action.description}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
              </GlassCard>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
