import { Skeleton } from "@/components/ui/skeleton";

interface ClassesSkeletonProps {
  viewMode: "cards" | "table" | "calendar";
}

export function ClassesSkeleton({ viewMode }: ClassesSkeletonProps) {
  if (viewMode === "calendar") {
    return (
      <div className="overflow-hidden rounded-xl border border-white/10 p-4">
        <div className="mb-4 flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 flex-1" />
          ))}
        </div>
        <Skeleton className="h-[480px] w-full" />
      </div>
    );
  }

  if (viewMode === "table") {
    return (
      <div className="space-y-3 rounded-xl border border-white/10 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-64 rounded-2xl" />
      ))}
    </div>
  );
}
