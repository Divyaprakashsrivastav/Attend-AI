import type { ClassItem } from "@/types/class";

export const CLASS_COLOR_STYLES: Record<
  string,
  { bg: string; border: string; text: string; dot: string; gradient: string }
> = {
  violet: {
    bg: "bg-violet-500/15",
    border: "border-violet-500/30",
    text: "text-violet-400",
    dot: "bg-violet-500",
    gradient: "from-violet-500/20 to-transparent",
  },
  emerald: {
    bg: "bg-emerald-500/15",
    border: "border-emerald-500/30",
    text: "text-emerald-400",
    dot: "bg-emerald-500",
    gradient: "from-emerald-500/20 to-transparent",
  },
  amber: {
    bg: "bg-amber-500/15",
    border: "border-amber-500/30",
    text: "text-amber-400",
    dot: "bg-amber-500",
    gradient: "from-amber-500/20 to-transparent",
  },
  sky: {
    bg: "bg-sky-500/15",
    border: "border-sky-500/30",
    text: "text-sky-400",
    dot: "bg-sky-500",
    gradient: "from-sky-500/20 to-transparent",
  },
  rose: {
    bg: "bg-rose-500/15",
    border: "border-rose-500/30",
    text: "text-rose-400",
    dot: "bg-rose-500",
    gradient: "from-rose-500/20 to-transparent",
  },
  cyan: {
    bg: "bg-cyan-500/15",
    border: "border-cyan-500/30",
    text: "text-cyan-400",
    dot: "bg-cyan-500",
    gradient: "from-cyan-500/20 to-transparent",
  },
  fuchsia: {
    bg: "bg-fuchsia-500/15",
    border: "border-fuchsia-500/30",
    text: "text-fuchsia-400",
    dot: "bg-fuchsia-500",
    gradient: "from-fuchsia-500/20 to-transparent",
  },
  orange: {
    bg: "bg-orange-500/15",
    border: "border-orange-500/30",
    text: "text-orange-400",
    dot: "bg-orange-500",
    gradient: "from-orange-500/20 to-transparent",
  },
};

export function getClassColorStyles(color: string) {
  return CLASS_COLOR_STYLES[color] ?? CLASS_COLOR_STYLES.violet!;
}

export function getClassInitials(cls: ClassItem): string {
  return cls.code
    .split(/[-\s]/)
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
}
