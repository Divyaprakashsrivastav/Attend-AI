"use client";

import {
  Bell,
  Bluetooth,
  Brain,
  Building2,
  Laptop,
  Moon,
  Shield,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { SETTINGS_NAV_ITEMS } from "@/constants/settings";
import type { SettingsSectionId } from "@/types/settings";

const navIcons = {
  institution: Building2,
  teacher: User,
  bluetooth: Bluetooth,
  ai: Brain,
  notifications: Bell,
  theme: Moon,
  security: Shield,
  devices: Laptop,
} as const;

interface SettingsNavProps {
  active: SettingsSectionId;
  onSelect: (id: SettingsSectionId) => void;
  className?: string;
}

export function SettingsNav({ active, onSelect, className }: SettingsNavProps) {
  return (
    <nav className={cn("space-y-1", className)}>
      {SETTINGS_NAV_ITEMS.map((item) => {
        const Icon = navIcons[item.id];
        const isActive = active === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
              isActive
                ? "border-violet-500/30 bg-violet-500/10 text-foreground"
                : "border-transparent text-muted-foreground hover:border-white/10 hover:bg-white/[0.03] hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0",
                isActive ? "text-violet-400" : "text-muted-foreground",
              )}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium">{item.label}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {item.description}
              </p>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
