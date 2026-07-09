"use client";

import { PieChart } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function AnalyticsPieCharts() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {[
        {
          title: "Verification methods",
          description: "How students were verified",
        },
        {
          title: "Attendance status",
          description: "Overall status distribution",
        },
        {
          title: "Proxy resolution",
          description: "Flagged proxy outcomes",
        },
      ].map((panel) => (
        <div
          key={panel.title}
          className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5"
        >
          <div className="mb-2">
            <h3 className="text-sm font-semibold">{panel.title}</h3>
            <p className="dashboard-muted text-xs">{panel.description}</p>
          </div>
          <DataEmptyState
            title="No data"
            description="Distribution charts will populate after attendance is recorded."
            icon={PieChart}
            className="min-h-[14rem]"
          />
        </div>
      ))}
    </div>
  );
}
