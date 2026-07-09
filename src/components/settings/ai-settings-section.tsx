"use client";

import { Brain, ScanFace } from "lucide-react";

import {
  SettingsCard,
  SettingsField,
  SettingsSection,
  SettingsToggleRow,
} from "@/components/settings/settings-primitives";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AI_MODEL_VERSIONS } from "@/constants/settings";
import type { AiSettings } from "@/types/settings";

interface AiSettingsSectionProps {
  data: AiSettings;
  onChange: (patch: Partial<AiSettings>) => void;
}

export function AiSettingsSection({ data, onChange }: AiSettingsSectionProps) {
  return (
    <SettingsSection
      title="AI settings"
      description="Face verification, liveness detection, and proxy flagging thresholds."
    >
      <SettingsCard>
        <div className="mb-4 flex items-center gap-2 text-fuchsia-400">
          <Brain className="size-4" />
          <span className="text-sm font-medium">Verification engine</span>
          <span className="ml-auto rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] text-fuchsia-300">
            {data.modelVersion}
          </span>
        </div>

        <div className="space-y-3">
          <SettingsToggleRow
            label="Face verification"
            description="Require facial match during attendance check-in"
            checked={data.faceVerificationEnabled}
            onCheckedChange={(checked) =>
              onChange({ faceVerificationEnabled: checked })
            }
          />
          <SettingsToggleRow
            label="Liveness detection"
            description="Block photos and screen replay attacks"
            checked={data.livenessDetection}
            onCheckedChange={(checked) =>
              onChange({ livenessDetection: checked })
            }
          />
          <SettingsToggleRow
            label="Auto-flag proxy attempts"
            description="Raise alerts when BLE and face signals mismatch"
            checked={data.autoFlagProxy}
            onCheckedChange={(checked) => onChange({ autoFlagProxy: checked })}
          />
          <SettingsToggleRow
            label="Retain verification snapshots"
            description="Store encrypted images for audit review"
            checked={data.retainSnapshots}
            onCheckedChange={(checked) =>
              onChange({ retainSnapshots: checked })
            }
          />
        </div>
      </SettingsCard>

      <SettingsCard>
        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField
            label="Confidence threshold (%)"
            description="Minimum match score to mark present"
          >
            <div className="flex items-center gap-3">
              <ScanFace className="size-4 shrink-0 text-fuchsia-400" />
              <Input
                type="number"
                min={70}
                max={99}
                value={data.confidenceThreshold}
                onChange={(e) =>
                  onChange({ confidenceThreshold: Number(e.target.value) })
                }
                className="border-white/10 bg-white/[0.03]"
              />
            </div>
          </SettingsField>
          <SettingsField label="Model version">
            <Select
              value={data.modelVersion}
              onValueChange={(value) => onChange({ modelVersion: value })}
            >
              <SelectTrigger className="w-full border-white/10 bg-white/[0.03]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AI_MODEL_VERSIONS.map((version) => (
                  <SelectItem key={version} value={version}>
                    {version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsField>
          <SettingsField
            label="Snapshot retention (days)"
            description="How long audit images are kept"
            className="sm:col-span-2"
          >
            <Input
              type="number"
              min={7}
              max={90}
              value={data.snapshotRetentionDays}
              onChange={(e) =>
                onChange({ snapshotRetentionDays: Number(e.target.value) })
              }
              disabled={!data.retainSnapshots}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
