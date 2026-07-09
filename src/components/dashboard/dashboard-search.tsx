"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { DASHBOARD_NAV_ITEMS } from "@/constants/dashboard";

export function DashboardSearch() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        className="relative h-9 w-full max-w-sm justify-start gap-2 border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.06] md:w-64 lg:w-80"
        onClick={() => setOpen(true)}
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden truncate sm:inline">Search dashboard...</span>
        <span className="truncate sm:hidden">Search...</span>
        <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search pages, students, sessions..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {DASHBOARD_NAV_ITEMS.map((item) => (
              <CommandItem
                key={item.id}
                onSelect={() => {
                  router.push(item.href);
                  setOpen(false);
                }}
              >
                <item.icon className="size-4" />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Quick actions">
            <CommandItem onSelect={() => setOpen(false)}>
              Start Bluetooth session
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              Export attendance report
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              View proxy alerts
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
