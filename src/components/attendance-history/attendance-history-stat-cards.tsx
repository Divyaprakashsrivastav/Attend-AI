"use client";

import { AlertTriangle, CheckCircle2, Clock, UserX } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AttendanceStatusStats } from "@/types/attendance-history";

interface AttendanceHistoryStatCardsProps {
  stats: AttendanceStatusStats;
}

export function AttendanceHistoryStatCards({
  stats,
}: AttendanceHistoryStatCardsProps) {
  const cards = [
    {
      label: "Present",
      value: stats.present,
      sub: `${stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}% of filtered`,
      icon: CheckCircle2,
      accent: "emerald",
    },
    {
      label: "Absent",
      value: stats.absent,
      sub: "Unverified or missing",
      icon: UserX,
      accent: "rose",
    },
    {
      label: "Late",
      value: stats.late,
      sub: "Arrived after grace period",
      icon: Clock,
      accent: "amber",
    },
    {
      label: "Proxy suspicion",
      value: stats.proxySuspicion,
      sub: "AI proxy risk review flags",
      icon: AlertTriangle,
      accent: "fuchsia",
    },
  ] as const;

  const accentMap = {
    emerald: {
      glow: "bg-emerald-500/15",
      icon: "text-emerald-400",
      border: "border-emerald-500/20",
    },
    rose: {
      glow: "bg-rose-500/15",
      icon: "text-rose-400",
      border: "border-rose-500/20",
    },
    amber: {
      glow: "bg-amber-500/15",
      icon: "text-amber-400",
      border: "border-amber-500/20",
    },
    fuchsia: {
      glow: "bg-fuchsia-500/15",
      icon: "text-fuchsia-400",
      border: "border-fuchsia-500/20",
    },
  } as const;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const accent = accentMap[card.accent];
        const Icon = card.icon;

        return (
          <div
            key={card.label}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/90 p-4"
          >
            <div
              className={cn(
                "pointer-events-none absolute -top-8 -right-8 size-20 rounded-full blur-2xl",
                accent.glow,
              )}
            />
            <div className="relative flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="dashboard-label text-xs">{card.label}</p>
                <p className="text-2xl font-bold tabular-nums">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.sub}</p>
              </div>
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl border bg-white/5",
                  accent.border,
                )}
              >
                <Icon className={cn("size-4", accent.icon)} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
