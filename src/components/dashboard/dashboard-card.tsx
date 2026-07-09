"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";
import { AnimatedCounter } from "@/components/common/animated-counter";
import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
  /** @deprecated Entry animations removed — prop kept for call-site compatibility */
  delay?: number;
}

export function DashboardCard({
  title,
  description,
  children,
  className,
  action,
}: DashboardCardProps) {
  return (
    <GlassCard variant="dashboard" className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground dark:text-white">
            {title}
          </h3>
          {description && (
            <p className="dashboard-muted mt-0.5 text-xs">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </GlassCard>
  );
}

interface DashboardStatCardProps {
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  description?: string;
  icon?: LucideIcon;
  /** @deprecated Entry animations removed — prop kept for call-site compatibility */
  delay?: number;
}

export function DashboardStatCard({
  label,
  value,
  suffix = "",
  decimals = 0,
  change,
  trend = "neutral",
  description,
  icon: Icon,
}: DashboardStatCardProps) {
  return (
    <GlassCard
      variant="dashboard"
      hover
      className="relative overflow-hidden p-5"
    >
      <div className="pointer-events-none absolute -top-8 -right-8 -z-10 size-24 rounded-full bg-violet-500/10 blur-2xl" />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-3">
          <p className="dashboard-label text-sm">{label}</p>
          <p className="text-3xl font-bold tracking-tight text-foreground dark:text-white">
            <AnimatedCounter
              value={value}
              suffix={suffix}
              decimals={decimals}
            />
          </p>
          {(change || description) && (
            <div className="flex items-center gap-2 text-xs">
              {change && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-medium",
                    trend === "up" && "bg-emerald-500/15 text-emerald-400",
                    trend === "down" && "bg-red-500/15 text-red-400",
                    trend === "neutral" && "bg-violet-500/15 text-violet-400",
                  )}
                >
                  {change}
                </span>
              )}
              {description && (
                <span className="dashboard-muted">{description}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <motion.div
            whileHover={{ scale: 1.05, rotate: 5 }}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5"
          >
            <Icon className="size-5 text-violet-400" />
          </motion.div>
        )}
      </div>
    </GlassCard>
  );
}
