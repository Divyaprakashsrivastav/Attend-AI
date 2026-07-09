"use client";

import { Bluetooth, Radio } from "lucide-react";

import {
  SettingsCard,
  SettingsField,
  SettingsSection,
  SettingsToggleRow,
} from "@/components/settings/settings-primitives";
import { Input } from "@/components/ui/input";
import type { BluetoothSettings } from "@/types/settings";

interface BluetoothSettingsSectionProps {
  data: BluetoothSettings;
  onChange: (patch: Partial<BluetoothSettings>) => void;
}

export function BluetoothSettingsSection({
  data,
  onChange,
}: BluetoothSettingsSectionProps) {
  return (
    <SettingsSection
      title="Bluetooth settings"
      description="Configure BLE beacon behavior, proximity range, and session scanning."
    >
      <SettingsCard>
        <div className="mb-4 flex items-center gap-2 text-cyan-400">
          <Bluetooth className="size-4" />
          <span className="text-sm font-medium">BLE configuration</span>
          {data.beaconEnabled && (
            <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400">
              <Radio className="size-3" />
              Beacon active
            </span>
          )}
        </div>

        <div className="space-y-3">
          <SettingsToggleRow
            label="Enable instructor beacon"
            description="Broadcast attendance session UUID to nearby devices"
            checked={data.beaconEnabled}
            onCheckedChange={(checked) => onChange({ beaconEnabled: checked })}
          />
          <SettingsToggleRow
            label="Auto-start sessions"
            description="Begin BLE scan when class schedule starts"
            checked={data.autoStartSessions}
            onCheckedChange={(checked) =>
              onChange({ autoStartSessions: checked })
            }
          />
          <SettingsToggleRow
            label="Background scanning"
            description="Continue scanning when app is minimized"
            checked={data.allowBackgroundScan}
            onCheckedChange={(checked) =>
              onChange({ allowBackgroundScan: checked })
            }
          />
        </div>
      </SettingsCard>

      <SettingsCard>
        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField
            label="Proximity radius (m)"
            description="Maximum detection distance"
          >
            <Input
              type="number"
              min={5}
              max={50}
              value={data.proximityRadius}
              onChange={(e) =>
                onChange({ proximityRadius: Number(e.target.value) })
              }
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField
            label="RSSI threshold (dBm)"
            description="Minimum signal strength to count as in-range"
          >
            <Input
              type="number"
              max={-40}
              min={-100}
              value={data.rssiThreshold}
              onChange={(e) =>
                onChange({ rssiThreshold: Number(e.target.value) })
              }
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField
            label="Scan interval (sec)"
            description="How often to poll for devices"
          >
            <Input
              type="number"
              min={1}
              max={30}
              value={data.scanInterval}
              onChange={(e) =>
                onChange({ scanInterval: Number(e.target.value) })
              }
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField
            label="Session timeout (min)"
            description="Auto-end session after inactivity"
          >
            <Input
              type="number"
              min={15}
              max={180}
              value={data.sessionTimeout}
              onChange={(e) =>
                onChange({ sessionTimeout: Number(e.target.value) })
              }
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
