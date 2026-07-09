"use client";

import { motion } from "framer-motion";
import {
  Bluetooth,
  ClipboardList,
  FileText,
  Radio,
  Settings,
  type LucideIcon,
} from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";

const placeholderIcons = {
  clipboard: ClipboardList,
  bluetooth: Bluetooth,
  file: FileText,
  radio: Radio,
  settings: Settings,
} as const;

export type PlaceholderIconName = keyof typeof placeholderIcons;

interface DashboardPlaceholderProps {
  title: string;
  description: string;
  icon: PlaceholderIconName;
}

export function DashboardPlaceholder({
  title,
  description,
  icon,
}: DashboardPlaceholderProps) {
  const Icon: LucideIcon = placeholderIcons[icon];
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <GlassCard
        variant="dashboard"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md p-8 text-center"
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-violet-500/10"
        >
          <Icon className="size-8 text-violet-400" />
        </motion.div>
        <h2 className="text-xl font-semibold text-foreground dark:text-white">
          {title}
        </h2>
        <p className="dashboard-muted mt-2 text-sm">{description}</p>
        <p className="dashboard-label mt-4 text-xs">
          Mock UI — backend integration coming in Phase 2
        </p>
      </GlassCard>
    </div>
  );
}
