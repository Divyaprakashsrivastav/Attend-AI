import { Skeleton } from "@/components/ui/skeleton";

export function UserProfileSkeleton({
  compact = false,
}: {
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Skeleton className="mx-auto size-16 rounded-full" />
      <Skeleton className="mx-auto h-5 w-40" />
      <Skeleton className="mx-auto h-4 w-56" />
    </div>
  );
}
