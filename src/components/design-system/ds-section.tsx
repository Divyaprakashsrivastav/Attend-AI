"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

interface DSSectionProps {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function DSSection({
  id,
  title,
  description,
  children,
  className,
}: DSSectionProps) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("scroll-mt-24 space-y-6", className)}
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </motion.section>
  );
}

interface DSPreviewProps {
  children: React.ReactNode;
  label?: string;
  className?: string;
}

export function DSPreview({ children, label, className }: DSPreviewProps) {
  return (
    <div className="space-y-2">
      {label && (
        <p className="font-mono text-xs text-muted-foreground">{label}</p>
      )}
      <div
        className={cn(
          "rounded-xl border border-white/10 bg-white/[0.02] p-6",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

interface DSGridProps {
  children: React.ReactNode;
  cols?: 1 | 2 | 3;
  className?: string;
}

export function DSGrid({ children, cols = 2, className }: DSGridProps) {
  return (
    <div
      className={cn(
        "grid gap-4",
        cols === 1 && "grid-cols-1",
        cols === 2 && "grid-cols-1 md:grid-cols-2",
        cols === 3 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
