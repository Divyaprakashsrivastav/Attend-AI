"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

interface AuthGlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthGlassCard({ children, className }: AuthGlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_8px_40px_rgba(0,0,0,0.4)] backdrop-blur-2xl",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
