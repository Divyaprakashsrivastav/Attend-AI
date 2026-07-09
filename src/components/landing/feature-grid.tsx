"use client";

import { motion } from "framer-motion";

import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { FEATURES } from "@/constants/landing";
import { cn } from "@/lib/utils";

export function FeatureGrid() {
  return (
    <SectionContainer id="features" className="relative">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_30%_at_50%_100%,rgba(120,80,255,0.08),transparent)]" />

      <SectionHeader
        badge="Features"
        title="Everything you need to"
        highlight="eliminate proxy attendance"
        description="A complete AI-powered platform built for modern educational institutions."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.5,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <motion.div
                whileHover={{ y: -4, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-sm"
              >
                <div
                  className={cn(
                    "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100",
                    feature.gradient,
                  )}
                />
                <div className="relative">
                  <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 transition-colors group-hover:border-white/20 group-hover:bg-white/10">
                    <Icon className="size-5 text-foreground" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
