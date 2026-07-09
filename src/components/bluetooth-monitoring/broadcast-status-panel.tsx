"use client";

import { motion } from "framer-motion";
import { Bluetooth, Copy, Pause, Play, Radio } from "lucide-react";
import { toast } from "sonner";

import { TeacherBleAdvertiserPanel } from "@/components/bluetooth-monitoring/teacher-ble-advertiser-panel";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BroadcastInfo } from "@/types/bluetooth-monitoring";

interface BroadcastStatusPanelProps {
  broadcast: BroadcastInfo;
  isMonitoring: boolean;
  onToggle: () => void | Promise<void>;
}

const statusStyles = {
  IDLE: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
  ACTIVE: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  STOPPED: "border-amber-500/30 bg-amber-500/10 text-amber-400",
} as const;

export function BroadcastStatusPanel({
  broadcast,
  isMonitoring,
  onToggle,
}: BroadcastStatusPanelProps) {
  const copySessionUuid = () => {
    void navigator.clipboard.writeText(broadcast.sessionUuid);
    toast.success("Session UUID copied");
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-violet-400 uppercase">
            Bluetooth eligibility
          </p>
          <div className="mt-1 flex items-center gap-2">
            <h3 className="text-lg font-semibold">Teacher BLE Beacon</h3>
            <Badge
              variant="outline"
              className={cn("capitalize", statusStyles[broadcast.status])}
            >
              {broadcast.status}
            </Badge>
          </div>
        </div>
        <Button
          size="sm"
          variant={isMonitoring ? "outline" : "default"}
          onClick={onToggle}
          className="gap-1.5"
        >
          {isMonitoring ? (
            <>
              <Pause className="size-4" />
              Stop
            </>
          ) : (
            <>
              <Play className="size-4" />
              Start
            </>
          )}
        </Button>
      </div>

      <TeacherBleAdvertiserPanel
        beaconName={broadcast.beaconName}
        serviceUuid={broadcast.serviceUuid}
        sessionUuid={broadcast.sessionUuid}
      />

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground uppercase">
              Session UUID
            </p>
            <div className="flex items-center justify-between gap-2">
              <p className="truncate font-mono text-xs">
                {broadcast.sessionUuid || "Pending"}
              </p>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={copySessionUuid}
                disabled={!broadcast.sessionUuid}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="TX Power" value={`${broadcast.txPower} dBm`} />
        <Metric label="Range" value={`${broadcast.rangeMeters}m`} />
        <Metric label="Threshold" value={`${broadcast.rssiThreshold} dBm`} />
        <Metric
          label="Started"
          value={
            broadcast.startedAt
              ? new Date(broadcast.startedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"
          }
        />
      </div>

      {isMonitoring && (
        <motion.div
          animate={{ opacity: 1 }}
          className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-400"
        >
          <motion.span
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <Radio className="size-3.5" />
          </motion.span>
          Eligibility session active. Students scan for the configured BLE
          service UUID and become eligible above the RSSI threshold.
        </motion.div>
      )}

      {!isMonitoring && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-xs text-muted-foreground">
          <Bluetooth className="size-3.5 text-cyan-400" />
          Use your Android BLE Advertiser app to broadcast the beacon. Student
          browsers scan for the service UUID; they cannot originate a broadcast.
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}
