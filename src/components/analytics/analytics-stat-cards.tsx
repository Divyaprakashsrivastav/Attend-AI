"use client";

import { BarChart3 } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { DataEmptyState } from "@/components/ui/data-empty-state";

interface AnalyticsStatCardsProps {
  liveSessions?: number;
  isLoading?: boolean;
}

export function AnalyticsStatCards({
  isLoading = false,
}: AnalyticsStatCardsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <DataEmptyState
      title="No analytics metrics yet"
      description="KPIs will populate after attendance sessions are recorded."
      icon={BarChart3}
      className="min-h-[8rem]"
    />
  );
}
