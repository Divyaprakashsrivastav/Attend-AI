"use client";

import { TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { cn } from "@/lib/utils";

interface AnalyticsTrendChartProps {
  period: "monthly" | "weekly";
  onPeriodChange: (period: "monthly" | "weekly") => void;
  className?: string;
}

export function AnalyticsTrendChart({
  period,
  onPeriodChange,
  className,
}: AnalyticsTrendChartProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-zinc-900/90 p-5",
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Attendance trends</h3>
          <p className="dashboard-muted text-xs">
            {period === "monthly"
              ? "Monthly rate and session volume"
              : "Daily rate this week"}
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-1">
          <Button
            size="sm"
            variant={period === "monthly" ? "default" : "ghost"}
            className="h-7 px-3 text-xs"
            onClick={() => onPeriodChange("monthly")}
          >
            Monthly
          </Button>
          <Button
            size="sm"
            variant={period === "weekly" ? "default" : "ghost"}
            className="h-7 px-3 text-xs"
            onClick={() => onPeriodChange("weekly")}
          >
            Weekly
          </Button>
        </div>
      </div>

      <DataEmptyState
        title="No trend data"
        description="Charts will appear once attendance history is available."
        icon={TrendingUp}
        className="min-h-[16rem]"
      />
    </div>
  );
}

export function AnalyticsAiVerificationTrend({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-zinc-900/90 p-5",
        className,
      )}
    >
      <div className="mb-4">
        <h3 className="text-sm font-semibold">AI verification rate</h3>
        <p className="dashboard-muted text-xs">
          Weekly face + liveness match accuracy
        </p>
      </div>
      <DataEmptyState
        title="No verification data"
        description="AI verification metrics will appear after sessions run."
        className="min-h-[16rem]"
      />
    </div>
  );
}
