"use client";

import { KeyRound, Shield } from "lucide-react";

import {
  SettingsCard,
  SettingsField,
  SettingsSection,
  SettingsToggleRow,
} from "@/components/settings/settings-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SecuritySettings } from "@/types/settings";

interface SecuritySettingsSectionProps {
  data: SecuritySettings;
  onChange: (patch: Partial<SecuritySettings>) => void;
}

export function SecuritySettingsSection({
  data,
  onChange,
}: SecuritySettingsSectionProps) {
  return (
    <SettingsSection
      title="Security"
      description="Authentication, session policies, and account protection."
    >
      <SettingsCard>
        <div className="mb-4 flex items-center gap-2 text-emerald-400">
          <Shield className="size-4" />
          <span className="text-sm font-medium">Account protection</span>
        </div>

        <div className="space-y-3">
          <SettingsToggleRow
            label="Two-factor authentication"
            description="Require OTP on new device sign-in"
            checked={data.twoFactorEnabled}
            onCheckedChange={(checked) =>
              onChange({ twoFactorEnabled: checked })
            }
          />
          <SettingsToggleRow
            label="Login alerts"
            description="Email when a new device accesses your account"
            checked={data.loginAlerts}
            onCheckedChange={(checked) => onChange({ loginAlerts: checked })}
          />
          <SettingsToggleRow
            label="Password for exports"
            description="Re-authenticate before downloading reports"
            checked={data.requirePasswordForExport}
            onCheckedChange={(checked) =>
              onChange({ requirePasswordForExport: checked })
            }
          />
        </div>
      </SettingsCard>

      <SettingsCard>
        <SettingsField
          label="Session timeout (minutes)"
          description="Auto sign-out after inactivity"
        >
          <Input
            type="number"
            min={15}
            max={480}
            value={data.sessionTimeoutMinutes}
            onChange={(e) =>
              onChange({ sessionTimeoutMinutes: Number(e.target.value) })
            }
            className="max-w-xs border-white/10 bg-white/[0.03]"
          />
        </SettingsField>
      </SettingsCard>

      <SettingsCard>
        <div className="mb-3 flex items-center gap-2">
          <KeyRound className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium">Change password</span>
        </div>
        <div className="grid max-w-md gap-3">
          <Input
            type="password"
            placeholder="Current password"
            className="border-white/10 bg-white/[0.03]"
          />
          <Input
            type="password"
            placeholder="New password"
            className="border-white/10 bg-white/[0.03]"
          />
          <Input
            type="password"
            placeholder="Confirm new password"
            className="border-white/10 bg-white/[0.03]"
          />
          <Button variant="outline" size="sm" className="w-fit">
            Update password
          </Button>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
