"use client";

import { RotateCcw, Save, Settings } from "lucide-react";

import { AiSettingsSection } from "@/components/settings/ai-settings-section";
import { BluetoothSettingsSection } from "@/components/settings/bluetooth-settings-section";
import { DeviceManagementSection } from "@/components/settings/device-management-section";
import { InstitutionProfileSection } from "@/components/settings/institution-profile-section";
import { NotificationSettingsSection } from "@/components/settings/notification-settings-section";
import { SecuritySettingsSection } from "@/components/settings/security-settings-section";
import { SettingsNav } from "@/components/settings/settings-nav";
import { SettingsPageSkeleton } from "@/components/settings/settings-page-skeleton";
import { TeacherProfileSection } from "@/components/settings/teacher-profile-section";
import { ThemeSettingsSection } from "@/components/settings/theme-settings-section";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSettings } from "@/hooks/use-settings";
import type { SettingsSectionId } from "@/types/settings";

export function SettingsPage() {
  const settings = useSettings();

  if (settings.isLoading) {
    return <SettingsPageSkeleton />;
  }

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Settings className="size-5 text-violet-400" />
            <h1 className="dashboard-heading text-2xl md:text-3xl">Settings</h1>
          </div>
          <p className="dashboard-subheading">
            Manage institution profile, integrations, security, and preferences
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => settings.resetSection(settings.activeSection)}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset section
          </Button>
          <Button
            size="sm"
            onClick={settings.saveSettings}
            disabled={!settings.hasChanges || settings.isSaving}
            className="gap-1.5"
          >
            <Save className="size-3.5" />
            {settings.isSaving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-4 rounded-2xl border border-white/10 bg-zinc-900/90 p-3">
            <SettingsNav
              active={settings.activeSection}
              onSelect={settings.setActiveSection}
            />
          </div>
        </aside>

        <div className="lg:hidden">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 pb-2">
              {(
                [
                  "institution",
                  "teacher",
                  "bluetooth",
                  "ai",
                  "notifications",
                  "theme",
                  "security",
                  "devices",
                ] as SettingsSectionId[]
              ).map((id) => (
                <Button
                  key={id}
                  size="sm"
                  variant={
                    settings.activeSection === id ? "default" : "outline"
                  }
                  onClick={() => settings.setActiveSection(id)}
                  className="capitalize"
                >
                  {id}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </div>

        <main className="min-w-0 rounded-2xl border border-white/10 bg-zinc-900/90 p-5 md:p-6">
          {settings.activeSection === "institution" && (
            <InstitutionProfileSection
              data={settings.institution}
              onChange={settings.updateInstitution}
            />
          )}
          {settings.activeSection === "teacher" && (
            <TeacherProfileSection
              data={settings.teacher}
              onChange={settings.updateTeacher}
            />
          )}
          {settings.activeSection === "bluetooth" && (
            <BluetoothSettingsSection
              data={settings.bluetooth}
              onChange={settings.updateBluetooth}
            />
          )}
          {settings.activeSection === "ai" && (
            <AiSettingsSection
              data={settings.ai}
              onChange={settings.updateAi}
            />
          )}
          {settings.activeSection === "notifications" && (
            <NotificationSettingsSection
              data={settings.notifications}
              onChange={settings.updateNotifications}
            />
          )}
          {settings.activeSection === "theme" && <ThemeSettingsSection />}
          {settings.activeSection === "security" && (
            <SecuritySettingsSection
              data={settings.security}
              onChange={settings.updateSecurity}
            />
          )}
          {settings.activeSection === "devices" && (
            <DeviceManagementSection
              devices={settings.devices}
              onRevoke={settings.revokeDevice}
              onToggleTrust={settings.toggleDeviceTrust}
            />
          )}
        </main>
      </div>
    </div>
  );
}
