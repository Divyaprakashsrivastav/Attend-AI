"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bluetooth, ShieldCheck } from "lucide-react";

import { formatEventTime } from "@/lib/bluetooth-monitoring/utils";
import { cn } from "@/lib/utils";
import type {
  DeviceEvent,
  DeviceEventType,
} from "@/types/bluetooth-monitoring";

interface DeviceEventsFeedProps {
  events: DeviceEvent[];
}

const eventConfig: Record<
  DeviceEventType,
  {
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    label: string;
  }
> = {
  detected: {
    icon: Bluetooth,
    color: "text-cyan-400 bg-cyan-500/15 border-cyan-500/20",
    label: "Teacher beacon detected",
  },
  eligible: {
    icon: ShieldCheck,
    color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/20",
    label: "Student became eligible",
  },
};

export function DeviceEventsFeed({ events }: DeviceEventsFeedProps) {
  return (
    <div className="space-y-1">
      <AnimatePresence initial={false} mode="popLayout">
        {events.length === 0 ? (
          <motion.p
            animate={{ opacity: 1 }}
            className="py-8 text-center text-sm text-muted-foreground"
          >
            Waiting for device events…
          </motion.p>
        ) : (
          events.map((event, index) => {
            const config = eventConfig[event.type];
            const Icon = config.icon;

            return (
              <motion.div
                key={event.id}
                layout
                initial={false}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={cn(
                  "flex gap-3 rounded-xl border px-3 py-2.5",
                  config.color,
                  index === 0 && "ring-1 ring-white/10",
                )}
              >
                <motion.div
                  animate={
                    event.type === "eligible"
                      ? { scale: [1, 1.15, 1] }
                      : { opacity: [0.7, 1, 0.7] }
                  }
                  transition={{ duration: 0.5 }}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/20"
                >
                  <Icon className="size-4" />
                </motion.div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{config.label}</p>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {event.studentName} · {event.deviceName}
                  </p>
                  {event.signalStrength !== undefined &&
                    event.signalStrength < 0 && (
                      <p className="mt-0.5 text-[10px] tabular-nums">
                        RSSI: {event.signalStrength} dBm
                      </p>
                    )}
                </div>
              </motion.div>
            );
          })
        )}
      </AnimatePresence>
    </div>
  );
}
