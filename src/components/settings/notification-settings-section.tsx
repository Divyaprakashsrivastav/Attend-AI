"use client";

import { Bell } from "lucide-react";

import {
  SettingsCard,
  SettingsSection,
  SettingsToggleRow,
} from "@/components/settings/settings-primitives";
import type { NotificationSettings } from "@/types/settings";

interface NotificationSettingsSectionProps {
  data: NotificationSettings;
  onChange: (patch: Partial<NotificationSettings>) => void;
}

export function NotificationSettingsSection({
  data,
  onChange,
}: NotificationSettingsSectionProps) {
  return (
    <SettingsSection
      title="Notification settings"
      description="Control email digests, alerts, and in-app notifications."
    >
      <SettingsCard>
        <div className="mb-4 flex items-center gap-2 text-amber-400">
          <Bell className="size-4" />
          <span className="text-sm font-medium">Alert preferences</span>
        </div>

        <div className="space-y-3">
          <SettingsToggleRow
            label="Daily email digest"
            description="Summary of attendance and proxy flags each morning"
            checked={data.emailDigest}
            onCheckedChange={(checked) => onChange({ emailDigest: checked })}
          />
          <SettingsToggleRow
            label="Proxy alerts"
            description="Instant notification when proxy attempt is detected"
            checked={data.proxyAlerts}
            onCheckedChange={(checked) => onChange({ proxyAlerts: checked })}
          />
          <SettingsToggleRow
            label="Session reminders"
            description="Remind you 10 minutes before scheduled sessions"
            checked={data.sessionReminders}
            onCheckedChange={(checked) =>
              onChange({ sessionReminders: checked })
            }
          />
          <SettingsToggleRow
            label="Low attendance alerts"
            description="Notify when class or student drops below threshold"
            checked={data.lowAttendanceAlerts}
            onCheckedChange={(checked) =>
              onChange({ lowAttendanceAlerts: checked })
            }
          />
          <SettingsToggleRow
            label="Weekly reports"
            description="Automated PDF report every Monday"
            checked={data.weeklyReports}
            onCheckedChange={(checked) => onChange({ weeklyReports: checked })}
          />
          <SettingsToggleRow
            label="Push notifications"
            description="Browser and mobile push alerts"
            checked={data.pushNotifications}
            onCheckedChange={(checked) =>
              onChange({ pushNotifications: checked })
            }
          />
          <SettingsToggleRow
            label="Sound effects"
            description="Play sound for live session events"
            checked={data.soundEnabled}
            onCheckedChange={(checked) => onChange({ soundEnabled: checked })}
          />
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
