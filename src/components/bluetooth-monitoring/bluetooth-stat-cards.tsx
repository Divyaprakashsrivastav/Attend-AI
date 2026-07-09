"use client";

import { motion } from "framer-motion";
import {
  Bluetooth,
  Radio,
  Signal,
  Smartphone,
  Users,
  Wifi,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface BluetoothStatCardsProps {
  connectedCount: number;
  nearbyCount: number;
  avgSignal: number;
  isMonitoring: boolean;
}

export function BluetoothStatCards({
  connectedCount,
  nearbyCount,
  avgSignal,
  isMonitoring,
}: BluetoothStatCardsProps) {
  const cards = [
    {
      label: "Connected students",
      value: String(connectedCount),
      sub: "Eligible right now",
      icon: Smartphone,
      accent: "emerald",
    },
    {
      label: "Nearby students",
      value: String(nearbyCount),
      sub: "Teacher beacon detected",
      icon: Wifi,
      accent: "cyan",
    },
    {
      label: "Avg. signal",
      value: `${avgSignal}%`,
      sub: "Classroom mesh",
      icon: Signal,
      accent: "violet",
    },
    {
      label: "Bluetooth status",
      value: isMonitoring ? "Live" : "Idle",
      sub: isMonitoring ? "Eligibility active" : "Waiting to start",
      icon: Radio,
      accent: "amber",
      pulse: isMonitoring,
    },
    {
      label: "Eligible students",
      value: String(connectedCount),
      sub: "Ready for attendance",
      icon: Users,
      accent: "sky",
    },
  ] as const;

  const accentMap = {
    emerald: {
      glow: "bg-emerald-500/15",
      icon: "text-emerald-400",
      border: "border-emerald-500/20",
    },
    cyan: {
      glow: "bg-cyan-500/15",
      icon: "text-cyan-400",
      border: "border-cyan-500/20",
    },
    violet: {
      glow: "bg-violet-500/15",
      icon: "text-violet-400",
      border: "border-violet-500/20",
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
    sky: {
      glow: "bg-sky-500/15",
      icon: "text-sky-400",
      border: "border-sky-500/20",
    },
  } as const;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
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
                <p className="text-xl font-bold tabular-nums">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.sub}</p>
              </div>
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl border bg-white/5",
                  accent.border,
                  "pulse" in card && card.pulse && "animate-pulse",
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

interface TeacherDeviceCardProps {
  name: string;
  sessionCode: string;
  sessionUuid: string;
  serviceUuid: string;
  rssiThreshold: number;
  txPower: number;
  rangeMeters: number;
  isMonitoring: boolean;
}

export function TeacherDeviceCard({
  name,
  sessionCode,
  sessionUuid,
  serviceUuid,
  rssiThreshold,
  txPower,
  rangeMeters,
  isMonitoring,
}: TeacherDeviceCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-cyan-500/15 to-transparent" />

      <div className="relative flex items-start gap-4">
        <div className="relative">
          <motion.div
            animate={
              isMonitoring
                ? {
                    boxShadow: [
                      "0 0 0 0 rgba(34,211,238,0.4)",
                      "0 0 0 12px rgba(34,211,238,0)",
                      "0 0 0 0 rgba(34,211,238,0)",
                    ],
                  }
                : {}
            }
            transition={{ duration: 2, repeat: Infinity }}
            className="flex size-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10"
          >
            <Bluetooth className="size-7 text-cyan-400" />
          </motion.div>
          {isMonitoring && (
            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-zinc-900 bg-emerald-500" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wider text-cyan-400 uppercase">
            Bluetooth beacon target
          </p>
          <h3 className="mt-0.5 text-lg font-semibold">{name}</h3>
          <p className="text-sm text-muted-foreground">
            Session {sessionCode} · students scan for the configured BLE service
          </p>

          <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
            <Detail
              icon={Bluetooth}
              label="BLE service UUID"
              value={serviceUuid}
              mono
            />
            <Detail
              icon={Bluetooth}
              label="Session UUID"
              value={sessionUuid || "Pending"}
              mono
            />
            <Detail
              icon={Signal}
              label="RSSI threshold"
              value={`${rssiThreshold} dBm`}
            />
            <Detail icon={Radio} label="TX power" value={`${txPower} dBm`} />
            <Detail icon={Bluetooth} label="Range" value={`${rangeMeters} m`} />
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            {isMonitoring
              ? "Broadcast the beacon from your Android BLE Advertiser app. Students verify proximity by scanning for the service UUID."
              : "Start Bluetooth eligibility after launching an attendance session to accept student detections."}
          </p>
        </div>
      </div>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2">
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <p
          className={cn(
            "truncate font-medium",
            mono && "font-mono text-[11px]",
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
