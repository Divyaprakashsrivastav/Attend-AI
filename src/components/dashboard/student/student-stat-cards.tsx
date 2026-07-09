"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { useUserProfile } from "@/hooks/use-user-profile";

export function StudentStatCards() {
  const { isLoading } = useUserProfile();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <DataEmptyState
      title="No attendance metrics yet"
      description="Stats for today's attendance, Bluetooth check-ins, and assignments will appear once you join classes and record sessions."
      className="min-h-[8rem]"
    />
  );
}
