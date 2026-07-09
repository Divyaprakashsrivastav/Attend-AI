"use client";

import { motion } from "framer-motion";

import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { TIMELINE_STEPS } from "@/constants/landing";

export function HowItWorks() {
  return (
    <SectionContainer id="how-it-works">
      <SectionHeader
        badge="How it works"
        title="From session start to"
        highlight="verified attendance"
        description="Five seamless steps powered by Bluetooth, AI, and real-time analytics."
      />

      <div className="relative mx-auto max-w-xl">
        <div className="absolute top-4 bottom-4 left-[23px] w-px bg-gradient-to-b from-violet-500/60 via-cyan-500/30 to-transparent" />

        <div className="space-y-8">
          {TIMELINE_STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative flex gap-5"
              >
                <div className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full border border-violet-500/30 bg-background shadow-[0_0_24px_rgba(139,92,246,0.15)]">
                  <Icon className="size-5 text-violet-400" />
                </div>

                <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-sm">
                  <span className="mb-1 inline-block text-xs font-medium text-violet-400">
                    Step {step.step}
                  </span>
                  <h3 className="mb-1 text-lg font-semibold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </SectionContainer>
  );
}
