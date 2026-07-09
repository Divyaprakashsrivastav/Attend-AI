"use client";

import { Bluetooth, Laptop, Smartphone, Tablet, Trash2 } from "lucide-react";

import {
  SettingsCard,
  SettingsSection,
} from "@/components/settings/settings-primitives";
import { SettingsSwitch } from "@/components/settings/settings-switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RegisteredDevice } from "@/types/settings";

interface DeviceManagementSectionProps {
  devices: RegisteredDevice[];
  onRevoke: (id: string) => void;
  onToggleTrust: (id: string) => void;
}

const deviceIcons = {
  phone: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  beacon: Bluetooth,
} as const;

export function DeviceManagementSection({
  devices,
  onRevoke,
  onToggleTrust,
}: DeviceManagementSectionProps) {
  return (
    <SettingsSection
      title="Device management"
      description="Trusted devices used for attendance sessions and dashboard access."
    >
      <SettingsCard className="space-y-3 p-0">
        {devices.map((device) => {
          const Icon = deviceIcons[device.type];

          return (
            <div
              key={device.id}
              className={cn(
                "flex flex-col gap-3 border-b border-white/10 p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between",
                device.current && "bg-violet-500/[0.03]",
              )}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                    device.trusted
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border-white/10 bg-white/5 text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{device.name}</p>
                    {device.current && (
                      <Badge
                        variant="outline"
                        className="border-violet-500/30 bg-violet-500/10 text-violet-300"
                      >
                        This device
                      </Badge>
                    )}
                    {!device.trusted && (
                      <Badge
                        variant="outline"
                        className="border-amber-500/30 bg-amber-500/10 text-amber-400"
                      >
                        Untrusted
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {device.platform} · {device.location}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Last active: {device.lastActive}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Trusted</span>
                  <SettingsSwitch
                    checked={device.trusted}
                    onCheckedChange={() => onToggleTrust(device.id)}
                    disabled={device.current}
                  />
                </div>
                {!device.current && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
                    onClick={() => onRevoke(device.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </SettingsCard>
    </SettingsSection>
  );
}
