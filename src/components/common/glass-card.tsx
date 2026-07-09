"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  /** Dashboard cards use higher contrast surfaces */
  variant?: "default" | "dashboard";
}

export function GlassCard({
  children,
  className,
  hover = false,
  variant = "default",
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      className={cn(
        "rounded-2xl border backdrop-blur-xl",
        variant === "dashboard"
          ? "border-white/10 bg-zinc-900/90 shadow-lg dark:bg-zinc-900/90 light:border-border/80 light:bg-white/95"
          : "border-white/10 bg-white/[0.03] shadow-[0_8px_32px_rgba(0,0,0,0.24)]",
        hover && "transition-colors duration-300 hover:border-white/20",
        hover &&
          (variant === "dashboard"
            ? "hover:bg-zinc-900"
            : "hover:bg-white/[0.06]"),
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
