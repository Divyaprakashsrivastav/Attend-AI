"use client";

import { BookOpen, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface ClassesEmptyStateProps {
  hasFilters: boolean;
  onCreate: () => void;
  onClearFilters: () => void;
}

export function ClassesEmptyState({
  hasFilters,
  onCreate,
  onClearFilters,
}: ClassesEmptyStateProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={<BookOpen className="size-6" />}
        title="No classes found"
        description="Try adjusting your search or status filter."
        action={
          <Button variant="outline" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={<BookOpen className="size-6" />}
      title="No classes yet"
      description="Create your first class to start assigning students, subjects, and schedules."
      action={
        <Button onClick={onCreate}>
          <Plus className="size-4" />
          Create class
        </Button>
      }
    />
  );
}
