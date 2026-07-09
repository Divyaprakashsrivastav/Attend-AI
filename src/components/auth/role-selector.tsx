"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { GraduationCap, Users } from "lucide-react";

import { AuthGlassCard } from "@/components/auth/auth-glass-card";
import { AUTH_ROLES, AUTH_ROUTES } from "@/constants/auth";
import { cn } from "@/lib/utils";

const ROLES = [
  {
    key: "student" as const,
    icon: GraduationCap,
    ...AUTH_ROLES.student,
  },
  {
    key: "teacher" as const,
    icon: Users,
    ...AUTH_ROLES.teacher,
  },
];

export function RoleSelector() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  return (
    <AuthGlassCard>
      <div className="space-y-4">
        <p className="text-center text-sm text-muted-foreground">
          Select your role to continue
        </p>
        <div className="grid gap-3">
          {ROLES.map((role, index) => (
            <motion.div
              key={role.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                href={
                  nextPath
                    ? `${role.loginPath}?next=${encodeURIComponent(nextPath)}`
                    : role.loginPath
                }
                className={cn(
                  "group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-all",
                  "hover:border-white/20 hover:bg-white/[0.06]",
                )}
              >
                <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 transition-colors group-hover:border-violet-500/30 group-hover:bg-violet-500/10">
                  <role.icon className="size-5 text-violet-400" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{role.label}</p>
                  <p className="text-sm text-muted-foreground">
                    {role.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-sm text-muted-foreground">
          New to AttendAI?{" "}
          <Link
            href={AUTH_ROUTES.register}
            className="font-medium text-foreground hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthGlassCard>
  );
}
