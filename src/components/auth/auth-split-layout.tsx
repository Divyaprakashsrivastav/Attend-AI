"use client";

import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

import { Logo } from "@/components/common/logo";
import { GradientText } from "@/components/common/gradient-text";
import { AuthGradientBackground } from "@/components/auth/auth-gradient-background";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  className?: string;
}

const FEATURES = [
  { icon: ShieldCheck, text: "Proxy-free attendance verification" },
  { icon: Sparkles, text: "AI-powered face & liveness detection" },
  { icon: GraduationCap, text: "Built for schools and universities" },
];

export function AuthSplitLayout({
  children,
  title,
  subtitle,
  className,
}: AuthSplitLayoutProps) {
  return (
    <div className={cn("relative flex min-h-screen", className)}>
      <AuthGradientBackground />

      {/* Left panel — branding */}
      <div className="relative hidden w-1/2 flex-col justify-between border-r border-white/10 p-12 lg:flex">
        <Link href={ROUTES.home}>
          <Logo />
        </Link>

        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Attendance.
              <br />
              Reimagined with <GradientText>AI</GradientText>.
            </h1>
            <p className="mt-4 max-w-md text-lg text-muted-foreground">
              Secure, intelligent attendance for modern educational
              institutions.
            </p>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="space-y-4"
          >
            {FEATURES.map((feature, i) => (
              <motion.li
                key={feature.text}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="flex items-center gap-3 text-muted-foreground"
              >
                <div className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <feature.icon className="size-4 text-violet-400" />
                </div>
                {feature.text}
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <p className="text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} AttendAI
        </p>
      </div>

      {/* Right panel — form */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="mb-8 lg:hidden">
          <Link href={ROUTES.home}>
            <Logo />
          </Link>
        </div>

        <div className="w-full max-w-md space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-center lg:text-left"
          >
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            {subtitle && (
              <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            )}
          </motion.div>

          {children}
        </div>
      </div>
    </div>
  );
}
