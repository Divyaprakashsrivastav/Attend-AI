"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";

import { GlassCard } from "@/components/common/glass-card";
import { SectionContainer } from "@/components/common/section-container";
import { SectionHeader } from "@/components/common/section-header";
import { Button } from "@/components/ui/button";
import { PRICING_PLANS } from "@/constants/landing";
import { cn } from "@/lib/utils";

export function Pricing() {
  return (
    <SectionContainer id="pricing">
      <SectionHeader
        badge="Pricing"
        title="Simple, transparent"
        highlight="pricing"
        description="Start free for 14 days. Scale as your institution grows."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {PRICING_PLANS.map((plan, index) => (
          <motion.div
            key={plan.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{
              duration: 0.5,
              delay: index * 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative"
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                Most popular
              </div>
            )}
            <GlassCard
              className={cn(
                "flex h-full flex-col p-6",
                plan.popular &&
                  "border-violet-500/30 bg-violet-500/[0.05] shadow-[0_0_40px_rgba(139,92,246,0.1)]",
              )}
              whileHover={{ y: -4 }}
            >
              <div className="mb-6">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {plan.description}
                </p>
              </div>

              <div className="mb-6">
                {plan.price !== null ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold">${plan.price}</span>
                    <span className="text-sm text-muted-foreground">
                      /month
                    </span>
                  </div>
                ) : (
                  <span className="text-4xl font-bold">Custom</span>
                )}
              </div>

              <ul className="mb-8 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm"
                  >
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className={cn(
                  "w-full",
                  plan.popular
                    ? "bg-white text-black hover:bg-white/90"
                    : "border-white/10 bg-white/5 hover:bg-white/10",
                )}
                variant={plan.popular ? "default" : "outline"}
                asChild
              >
                <Link href="#">{plan.cta}</Link>
              </Button>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </SectionContainer>
  );
}
