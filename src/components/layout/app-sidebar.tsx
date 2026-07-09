"use client";

import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  href?: string;
  active?: boolean;
  badge?: string;
}

interface AppSidebarProps {
  logo?: React.ReactNode;
  items: SidebarNavItem[];
  footer?: React.ReactNode;
  className?: string;
  onItemClick?: (id: string) => void;
}

export function AppSidebar({
  logo,
  items,
  footer,
  className,
  onItemClick,
}: AppSidebarProps) {
  return (
    <aside
      className={cn(
        "flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      {logo && (
        <div className="flex h-14 items-center border-b border-sidebar-border px-4">
          {logo}
        </div>
      )}
      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => {
          const content = (
            <>
              {item.icon && (
                <span className="flex size-5 shrink-0 items-center justify-center">
                  {item.icon}
                </span>
              )}
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[10px] font-medium">
                  {item.badge}
                </span>
              )}
            </>
          );

          const itemClass = cn(
            "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
            item.active
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
              : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
          );

          if (item.href) {
            return (
              <a key={item.id} href={item.href} className={itemClass}>
                {content}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onItemClick?.(item.id)}
              className={itemClass}
            >
              {content}
            </button>
          );
        })}
      </nav>
      {footer && (
        <div className="border-t border-sidebar-border p-3">{footer}</div>
      )}
    </aside>
  );
}
