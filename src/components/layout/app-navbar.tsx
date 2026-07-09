"use client";

import { cn } from "@/lib/utils";

interface AppNavbarProps {
  logo?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  transparent?: boolean;
}

export function AppNavbar({
  logo,
  children,
  actions,
  className,
  transparent = false,
}: AppNavbarProps) {
  return (
    <header
      className={cn(
        "flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4",
        transparent
          ? "border-transparent bg-transparent"
          : "border-border bg-background/80 backdrop-blur-xl",
        className,
      )}
    >
      <div className="flex items-center gap-6">
        {logo}
        {children && (
          <nav className="hidden items-center gap-1 md:flex">{children}</nav>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

interface AppNavbarLinkProps {
  href: string;
  children: React.ReactNode;
  active?: boolean;
}

export function AppNavbarLink({ href, children, active }: AppNavbarLinkProps) {
  return (
    <a
      href={href}
      className={cn(
        "rounded-md px-3 py-1.5 text-sm transition-colors",
        active
          ? "bg-accent font-medium text-accent-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </a>
  );
}
