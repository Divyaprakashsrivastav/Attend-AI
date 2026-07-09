"use client";

import { motion } from "framer-motion";

import { AnimatedCounter } from "@/components/common/animated-counter";
import { SectionContainer } from "@/components/common/section-container";
import { STATS } from "@/constants/landing";

export function Statistics() {
  return (
    <SectionContainer className="border-y border-white/5 bg-white/[0.01]">
      <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
        {STATS.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.5,
              delay: index * 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="text-center"
          >
            <p className="text-4xl font-bold tracking-tight sm:text-5xl">
              <AnimatedCounter
                value={stat.value}
                suffix={stat.suffix}
                decimals={"decimals" in stat ? stat.decimals : 0}
              />
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{stat.label}</p>
          </motion.div>
        ))}
      </div>
    </SectionContainer>
  );
}
