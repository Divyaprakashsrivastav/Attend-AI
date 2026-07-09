"use client";

import { motion } from "framer-motion";
import {
  Bluetooth,
  Loader2,
  MapPinned,
  Radio,
  ShieldCheck,
  Signal,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useStudentBluetoothEligibility } from "@/hooks/use-student-bluetooth-eligibility";
import type { JoinableSession } from "@/types/attendance-session-live";

function statusTone(status: string) {
  if (status === "ELIGIBLE") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }
  return "border-amber-500/30 bg-amber-500/10 text-amber-300";
}

interface StudentBluetoothEligibilityProps {
  session: JoinableSession;
}

export function StudentBluetoothEligibility({
  session,
}: StudentBluetoothEligibilityProps) {
  const bluetooth = useStudentBluetoothEligibility(session.session_id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-zinc-950/90 to-violet-500/10 p-5 shadow-[0_24px_80px_rgba(34,211,238,0.12)] backdrop-blur-xl"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="relative mt-0.5 flex size-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
            <Bluetooth className="size-6 text-cyan-300" />
            {(bluetooth.scanStatus === "starting" ||
              bluetooth.scanStatus === "scanning") && (
              <motion.span
                animate={{ scale: [1, 1.5, 1], opacity: [0.8, 0, 0.8] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="absolute inset-0 rounded-2xl border border-cyan-400/40"
              />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold">Bluetooth eligibility</h3>
              <Badge
                variant="outline"
                className={statusTone(bluetooth.eligibilityStatus)}
              >
                {bluetooth.eligibilityStatus}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {bluetooth.status?.reason ?? bluetooth.scanMessage}
            </p>
          </div>
        </div>

        {(bluetooth.scanStatus === "permission_required" ||
          bluetooth.scanStatus === "error") && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void bluetooth.startScanning()}
          >
            Enable scan
          </Button>
        )}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={
            bluetooth.scanStatus === "starting" ||
            bluetooth.scanStatus === "scanning" ? (
              <Loader2 className="size-4 animate-spin text-cyan-300" />
            ) : (
              <Radio className="size-4 text-cyan-300" />
            )
          }
          label="Bluetooth status"
          value={bluetooth.scanStatus.replace(/_/g, " ")}
        />
        <Metric
          icon={<Signal className="size-4 text-cyan-300" />}
          label="RSSI"
          value={
            bluetooth.rssi !== null
              ? `${bluetooth.rssi} dBm`
              : `Threshold ${bluetooth.status?.rssi_threshold ?? -70} dBm`
          }
        />
        <Metric
          icon={<MapPinned className="size-4 text-cyan-300" />}
          label="Estimated distance"
          value={
            bluetooth.estimatedDistanceMeters !== null
              ? `${bluetooth.estimatedDistanceMeters.toFixed(2)} m`
              : "Awaiting beacon"
          }
        />
        <Metric
          icon={<ShieldCheck className="size-4 text-cyan-300" />}
          label="Device name"
          value={bluetooth.deviceName ?? bluetooth.status?.beacon_name ?? "—"}
        />
      </div>

      {!bluetooth.isSupported && (
        <p className="mt-4 text-xs text-amber-300">
          Your browser does not support Web Bluetooth scanning. Eligibility can
          only update automatically in supported Chrome/Edge environments.
        </p>
      )}
    </motion.div>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-2 truncate text-sm font-semibold">{value}</p>
    </div>
  );
}
