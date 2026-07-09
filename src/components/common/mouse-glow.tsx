"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

interface MouseGlowProps {
  x: number;
  y: number;
  className?: string;
}

export function MouseGlow({ x, y, className }: MouseGlowProps) {
  return (
    <motion.div
      className={cn(
        "pointer-events-none absolute size-[500px] rounded-full opacity-40 blur-[100px]",
        className,
      )}
      style={{
        background:
          "radial-gradient(circle, rgba(139,92,246,0.35) 0%, rgba(6,182,212,0.15) 40%, transparent 70%)",
        left: x - 250,
        top: y - 250,
      }}
      animate={{ left: x - 250, top: y - 250 }}
      transition={{ type: "spring", damping: 30, stiffness: 200, mass: 0.5 }}
    />
  );
}
