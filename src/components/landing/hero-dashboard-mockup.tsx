"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bluetooth,
  CheckCircle2,
  ScanFace,
  TrendingUp,
  Users,
} from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";
import { cn } from "@/lib/utils";

interface FloatingCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
}

function FloatingCard({
  children,
  className,
  delay = 0,
  duration = 4,
  y = 8,
}: FloatingCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <motion.div
        animate={{ y: [-y, y, -y] }}
        transition={{
          duration,
          repeat: Infinity,
          ease: "easeInOut",
          delay,
        }}
      >
        <GlassCard className="p-4">{children}</GlassCard>
      </motion.div>
    </motion.div>
  );
}

function MiniBar({ height, delay }: { height: number; delay: number }) {
  return (
    <motion.div
      className="w-2 rounded-full bg-gradient-to-t from-violet-500 to-cyan-400"
      initial={{ height: 0 }}
      animate={{ height }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}

export function HeroDashboardMockup() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-lg lg:max-w-none">
      {/* Ambient glow */}
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-violet-500/20 via-transparent to-cyan-500/20 blur-3xl" />

      {/* Main dashboard frame */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative rounded-3xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Live Session</p>
            <p className="text-sm font-semibold">CS 101 — Morning</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
            Active
          </span>
        </div>

        <div className="flex h-24 items-end justify-center gap-1.5 rounded-xl bg-white/[0.03] p-4">
          {[40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 88].map((h, i) => (
            <MiniBar key={i} height={h * 0.6} delay={0.3 + i * 0.05} />
          ))}
        </div>
      </motion.div>

      {/* Floating cards */}
      <FloatingCard
        className="absolute -left-4 top-8 w-44 sm:-left-8 sm:w-48"
        delay={0.4}
        duration={5}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-violet-500/20">
            <Users className="size-4 text-violet-400" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Students Present</p>
            <p className="text-lg font-bold">47/52</p>
          </div>
        </div>
      </FloatingCard>

      <FloatingCard
        className="absolute -right-2 top-20 w-40 sm:-right-6 sm:w-44"
        delay={0.6}
        duration={4.5}
        y={6}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-cyan-500/20">
            <TrendingUp className="size-4 text-cyan-400" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Attendance Today</p>
            <p className="text-lg font-bold">94.2%</p>
          </div>
        </div>
      </FloatingCard>

      <FloatingCard
        className="absolute -left-2 bottom-32 w-44 sm:-left-6 sm:w-48"
        delay={0.8}
        duration={5.5}
        y={10}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-fuchsia-500/20">
            <ScanFace className="size-4 text-fuchsia-400" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">AI Confidence</p>
            <p className="text-lg font-bold">99.8%</p>
          </div>
        </div>
      </FloatingCard>

      <FloatingCard
        className="absolute -right-4 bottom-40 w-44 sm:-right-8 sm:w-48"
        delay={1}
        duration={4}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/20">
            <AlertTriangle className="size-4 text-amber-400" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Proxy Alerts</p>
            <p className="text-lg font-bold text-amber-400">2 flagged</p>
          </div>
        </div>
      </FloatingCard>

      <FloatingCard
        className="absolute bottom-4 left-1/2 w-52 -translate-x-1/2 sm:w-56"
        delay={1.2}
        duration={6}
        y={5}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bluetooth className="size-4 text-blue-400" />
            <div>
              <p className="text-[10px] text-muted-foreground">Bluetooth</p>
              <p className="text-xs font-medium text-emerald-400">Connected</p>
            </div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-400" />
            <div>
              <p className="text-[10px] text-muted-foreground">Face Verify</p>
              <p className="text-xs font-medium text-emerald-400">Verified</p>
            </div>
          </div>
        </div>
      </FloatingCard>

      {/* Decorative rings */}
      <motion.div
        className={cn(
          "pointer-events-none absolute -inset-4 rounded-[2rem] border border-white/5",
        )}
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}
