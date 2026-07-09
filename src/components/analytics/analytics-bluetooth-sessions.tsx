"use client";

import { Bluetooth } from "lucide-react";

import { DataEmptyState } from "@/components/ui/data-empty-state";
import { cn } from "@/lib/utils";

export function AnalyticsBluetoothSessions({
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
      <div className="mb-4 flex items-center gap-2">
        <Bluetooth className="size-4 text-cyan-400" />
        <div>
          <h3 className="text-sm font-semibold">Bluetooth sessions</h3>
          <p className="dashboard-muted text-xs">
            Weekly BLE session volume and device reach
          </p>
        </div>
      </div>

      <DataEmptyState
        title="No BLE session data"
        description="Bluetooth session metrics will appear after you run classroom sessions."
        icon={Bluetooth}
        className="min-h-[12rem]"
      />
    </div>
  );
}
