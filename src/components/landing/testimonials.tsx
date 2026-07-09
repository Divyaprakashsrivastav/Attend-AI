"use client";

import { motion } from "framer-motion";
import { Quote } from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";
import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { TESTIMONIALS } from "@/constants/landing";

export function Testimonials() {
  return (
    <SectionContainer id="testimonials">
      <SectionHeader
        badge="Testimonials"
        title="Trusted by"
        highlight="leading institutions"
        description="Hear from educators who transformed attendance management with AttendAI."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {TESTIMONIALS.map((testimonial, index) => (
          <motion.div
            key={testimonial.author}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{
              duration: 0.5,
              delay: index * 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <GlassCard
              hover
              className="flex h-full flex-col p-6"
              whileHover={{ y: -4 }}
            >
              <Quote className="mb-4 size-8 text-violet-400/40" />
              <p className="mb-6 flex-1 text-sm leading-relaxed text-muted-foreground">
                &ldquo;{testimonial.quote}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-cyan-500/30 text-xs font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="text-sm font-medium">{testimonial.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role}, {testimonial.institution}
                  </p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </SectionContainer>
  );
}
