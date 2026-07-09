"use client";

import { cn } from "@/lib/utils";

interface SettingsSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
}

export function SettingsSwitch({
  checked,
  onCheckedChange,
  disabled,
  id,
}: SettingsSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? "border-violet-500 bg-violet-500"
          : "border-white/20 bg-white/10",
      )}
    >
      <span
        className={cn(
          "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
          "mt-0.5",
        )}
      />
    </button>
  );
}
