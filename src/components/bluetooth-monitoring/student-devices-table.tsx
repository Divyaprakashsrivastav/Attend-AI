"use client";

import { motion } from "framer-motion";
import { Bluetooth, ShieldCheck, WifiOff } from "lucide-react";

import { StudentAvatar } from "@/components/students/student-avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getSignalBarColor,
  getSignalColor,
  getSignalLabel,
} from "@/lib/bluetooth-monitoring/utils";
import { cn } from "@/lib/utils";
import type { StudentDevice } from "@/types/bluetooth-monitoring";

interface StudentDevicesTableProps {
  devices: StudentDevice[];
}

const statusConfig = {
  nearby: {
    label: "Nearby",
    style: "border-cyan-500/20 bg-cyan-500/10 text-cyan-400",
    icon: Bluetooth,
  },
  eligible: {
    label: "Eligible",
    style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    icon: ShieldCheck,
  },
  "out-of-range": {
    label: "Out of range",
    style: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    icon: WifiOff,
  },
  scanning: {
    label: "Scanning",
    style: "border-zinc-500/20 bg-zinc-500/10 text-zinc-400",
    icon: Bluetooth,
  },
} as const;

export function StudentDevicesTable({ devices }: StudentDevicesTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-transparent">
            <TableHead className="text-muted-foreground">Student</TableHead>
            <TableHead className="hidden text-muted-foreground md:table-cell">
              Device
            </TableHead>
            <TableHead className="text-muted-foreground">Signal</TableHead>
            <TableHead className="hidden text-muted-foreground sm:table-cell">
              Strength
            </TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {devices.map((device) => {
            const config = statusConfig[device.status];
            const Icon = config.icon;

            return (
              <TableRow
                key={device.id}
                className={cn(
                  "border-white/10 transition-colors hover:bg-white/[0.03]",
                  device.status === "out-of-range" && "bg-amber-500/[0.03]",
                  device.status === "eligible" && "bg-emerald-500/[0.02]",
                )}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <StudentAvatar
                      student={device}
                      size="sm"
                      showStatus
                      status={
                        device.status === "eligible" ? "active" : "inactive"
                      }
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{device.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {device.rollNumber}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm md:table-cell">
                  {device.deviceName}
                </TableCell>
                <TableCell>
                  <div className="flex min-w-[100px] items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className={cn(
                          "h-full rounded-full",
                          device.signalStrength > 0
                            ? getSignalBarColor(device.signalStrength)
                            : "bg-zinc-600",
                        )}
                        animate={{
                          width: `${device.signalStrength}%`,
                        }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                    <span
                      className={cn(
                        "w-8 text-xs tabular-nums",
                        device.signalStrength > 0
                          ? getSignalColor(device.signalStrength)
                          : "text-muted-foreground",
                      )}
                    >
                      {device.signalStrength > 0
                        ? `${device.signalStrength}%`
                        : "—"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="hidden text-xs sm:table-cell">
                  {device.signalStrength > 0
                    ? getSignalLabel(device.signalStrength)
                    : "—"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn("gap-1 capitalize", config.style)}
                  >
                    <Icon className="size-3" />
                    {config.label}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
