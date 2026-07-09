import { GraduationCap } from "lucide-react";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-4" aria-hidden />
      </div>
      {showWordmark && (
        <span className="text-lg font-semibold tracking-tight">AttendAI</span>
      )}
    </div>
  );
}
