"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Student } from "@/types/student";

interface StudentAvatarProps {
  student: Pick<Student, "name" | "photoUrl">;
  size?: "sm" | "default" | "lg";
  className?: string;
  showStatus?: boolean;
  status?: Student["status"];
}

const sizeClasses = {
  sm: "size-8 text-xs",
  default: "size-10 text-sm",
  lg: "size-16 text-lg",
} as const;

const statusColors = {
  active: "bg-emerald-500",
  inactive: "bg-zinc-500",
  suspended: "bg-red-500",
} as const;

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function StudentAvatar({
  student,
  size = "default",
  className,
  showStatus = false,
  status = "active",
}: StudentAvatarProps) {
  return (
    <div className={cn("relative shrink-0", className)}>
      <Avatar
        size={size}
        className={cn("ring-2 ring-white/10", sizeClasses[size])}
      >
        <AvatarImage src={student.photoUrl} alt={student.name} />
        <AvatarFallback className="bg-violet-500/20 font-medium text-violet-300">
          {getInitials(student.name)}
        </AvatarFallback>
      </Avatar>
      {showStatus && (
        <span
          className={cn(
            "absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-zinc-900",
            statusColors[status],
          )}
          aria-hidden
        />
      )}
    </div>
  );
}
