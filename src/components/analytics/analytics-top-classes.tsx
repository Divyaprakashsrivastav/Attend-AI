"use client";

import { Medal } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function AnalyticsTopClasses() {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="mb-4 flex items-center gap-2">
        <Medal className="size-4 text-amber-400" />
        <div>
          <h3 className="text-sm font-semibold">Top performing classes</h3>
          <p className="dashboard-muted text-xs">
            Highest attendance rates this semester
          </p>
        </div>
      </div>

      <DataEmptyState
        title="No class rankings yet"
        description="Top classes will appear once you have attendance history."
        icon={Medal}
        className="min-h-[12rem]"
      />
    </div>
  );
}
