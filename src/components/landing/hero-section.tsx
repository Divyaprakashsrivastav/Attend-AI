"use client";

import { ArrowRight, Play } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { FadeIn } from "@/components/common/fade-in";
import { GradientText } from "@/components/common/gradient-text";
import { MouseGlow } from "@/components/common/mouse-glow";
import { HeroDashboardMockup } from "@/components/landing/hero-dashboard-mockup";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TRUSTED_BY } from "@/constants/landing";
import { useMousePosition } from "@/hooks/use-mouse-position";

export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const mouse = useMousePosition(containerRef);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-32"
    >
      {/* Background layers */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(120,80,255,0.18),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,rgba(6,182,212,0.08),transparent)]" />
        <div className="absolute inset-0 bg-grid bg-grid-fade opacity-40" />
        <MouseGlow x={mouse.x} y={mouse.y} />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left */}
          <div className="flex flex-col gap-8">
            <FadeIn>
              <Badge variant="gradient" className="w-fit px-3 py-1 text-xs">
                AI Powered Attendance Platform
              </Badge>
            </FadeIn>

            <FadeIn delay={0.1}>
              <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Attendance.
                <br />
                Reimagined with <GradientText>AI</GradientText>.
              </h1>
            </FadeIn>

            <FadeIn delay={0.2}>
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                Eliminate proxy attendance using Bluetooth proximity, facial
                verification, liveness detection, and intelligent classroom
                analytics.
              </p>
            </FadeIn>

            <FadeIn delay={0.3}>
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  size="lg"
                  className="group h-12 bg-white px-6 text-black hover:bg-white/90"
                  asChild
                >
                  <Link href="#pricing">
                    Get Started
                    <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-white/10 bg-white/5 px-6 backdrop-blur-sm hover:bg-white/10"
                >
                  <Play className="size-4 fill-current" />
                  Watch Demo
                </Button>
              </div>
            </FadeIn>

            <FadeIn delay={0.4}>
              <div className="flex flex-col gap-3">
                <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Trusted by
                </p>
                <div className="flex flex-wrap items-center gap-6">
                  {TRUSTED_BY.map((name) => (
                    <span
                      key={name}
                      className="text-sm font-medium text-muted-foreground/80"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </FadeIn>
          </div>

          {/* Right */}
          <FadeIn delay={0.3} direction="left">
            <HeroDashboardMockup />
          </FadeIn>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
