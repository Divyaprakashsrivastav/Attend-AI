"use client";

import { GraduationCap, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface StudentsEmptyStateProps {
  hasFilters: boolean;
  onAddStudent: () => void;
  onResetFilters: () => void;
}

export function StudentsEmptyState({
  hasFilters,
  onAddStudent,
  onResetFilters,
}: StudentsEmptyStateProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={<GraduationCap className="size-6" />}
        title="No students match your filters"
        description="Try adjusting search terms or clearing filters to see more results."
        action={
          <Button variant="outline" onClick={onResetFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={<GraduationCap className="size-6" />}
      title="No students yet"
      description="Get started by adding your first student or importing a CSV roster."
      action={
        <Button onClick={onAddStudent}>
          <UserPlus className="size-4" />
          Add student
        </Button>
      }
    />
  );
}
