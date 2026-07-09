"use client";

import { ShieldAlert } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";
import { cn } from "@/lib/utils";

export function AnalyticsProxyStats({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-zinc-900/90 p-5",
        className,
      )}
    >
      <div className="mb-4 flex items-center gap-2">
        <ShieldAlert className="size-4 text-rose-400" />
        <div>
          <h3 className="text-sm font-semibold">Proxy statistics</h3>
          <p className="dashboard-muted text-xs">
            Weekly proxy attempts and resolution
          </p>
        </div>
      </div>

      <DataEmptyState
        title="No proxy statistics"
        description="Proxy attempt data will appear when sessions flag suspicious check-ins."
        icon={ShieldAlert}
        className="min-h-[12rem]"
      />
    </div>
  );
}
