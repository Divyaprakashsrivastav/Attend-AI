"use client";

import { motion } from "framer-motion";
import { Radio, Smartphone } from "lucide-react";

import {
  getSignalBarColor,
  rssiToPercent,
} from "@/lib/bluetooth-monitoring/utils";
import { cn } from "@/lib/utils";
import type { NearbyDevice } from "@/types/bluetooth-monitoring";

interface NearbyDevicesPanelProps {
  devices: NearbyDevice[];
  isMonitoring: boolean;
}

export function NearbyDevicesPanel({
  devices,
  isMonitoring,
}: NearbyDevicesPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Nearby devices</h4>
        <span className="text-xs text-muted-foreground">
          {devices.length} detected
        </span>
      </div>

      <div className="space-y-2">
        {devices.map((device) => {
          const strength = rssiToPercent(device.rssi);

          return (
            <div
              key={device.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3"
            >
              <div className="relative flex size-10 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                <Smartphone className="size-4 text-cyan-400" />
                {isMonitoring && (
                  <motion.span
                    animate={{ scale: [1, 1.4, 1], opacity: [0.8, 0, 0.8] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                    }}
                    className="absolute inset-0 rounded-lg border border-cyan-400/40"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{device.name}</p>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {device.rssi} dBm
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className={cn(
                        "h-full rounded-full",
                        getSignalBarColor(strength),
                      )}
                      animate={{ width: `${strength}%` }}
                      transition={{ duration: 0.6 }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    {device.distance.toFixed(1)}m
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Last ping:{" "}
                  {new Date(device.lastPing).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {isMonitoring && (
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground"
        >
          <Radio className="size-3" />
          Scanning for new devices…
        </motion.div>
      )}
    </div>
  );
}
