"use client";

import { DataEmptyState } from "@/components/ui/data-empty-state";

export function StudentsTable() {
  return (
    <DataEmptyState
      title="No students to display"
      description="Students enrolled in your classes will appear here once class rosters are set up."
    />
  );
}
