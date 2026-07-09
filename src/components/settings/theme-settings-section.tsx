"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import {
  SettingsCard,
  SettingsSection,
} from "@/components/settings/settings-primitives";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  {
    id: "light",
    label: "Light",
    description: "Bright interface for well-lit rooms",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Dark",
    description: "Default AttendAI experience",
    icon: Moon,
  },
  {
    id: "system",
    label: "System",
    description: "Match your device preference",
    icon: Monitor,
  },
] as const;

export function ThemeSettingsSection() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const active = mounted ? (theme ?? "dark") : "dark";

  return (
    <SettingsSection
      title="Theme"
      description="Choose how AttendAI looks on your device."
    >
      <SettingsCard>
        <div className="grid gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = active === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTheme(option.id)}
                disabled={!mounted}
                className={cn(
                  "flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                  isActive
                    ? "border-violet-500/40 bg-violet-500/10 ring-1 ring-violet-500/20"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]",
                )}
              >
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg border",
                    isActive
                      ? "border-violet-500/30 bg-violet-500/15 text-violet-400"
                      : "border-white/10 bg-white/5 text-muted-foreground",
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="font-medium">{option.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
