"use client";

import { Filter, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_SEMESTERS,
} from "@/constants/students";
import { cn } from "@/lib/utils";
import type { StudentFilters } from "@/types/student";

interface StudentsFiltersProps {
  filters: StudentFilters;
  onChange: (patch: Partial<StudentFilters>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  className?: string;
}

export function StudentsFilters({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  className,
}: StudentsFiltersProps) {
  return (
    <div
      className={cn(
        "grid gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5",
        className,
      )}
    >
      <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-5">
        <Filter className="size-4 text-violet-400" />
        <span className="text-sm font-medium">Filters</span>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="ml-auto h-7 gap-1 text-xs"
          >
            <X className="size-3" />
            Clear all
          </Button>
        )}
      </div>

      <FilterField label="Department">
        <Select
          value={filters.department}
          onValueChange={(value) => onChange({ department: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {STUDENT_DEPARTMENTS.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Semester">
        <Select
          value={filters.semester}
          onValueChange={(value) => onChange({ semester: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All semesters" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All semesters</SelectItem>
            {STUDENT_SEMESTERS.map((sem) => (
              <SelectItem key={sem} value={String(sem)}>
                Semester {sem}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Section">
        <Select
          value={filters.section}
          onValueChange={(value) => onChange({ section: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All sections" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sections</SelectItem>
            {STUDENT_SECTIONS.map((section) => (
              <SelectItem key={section} value={section}>
                Section {section}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Attendance">
        <Select
          value={filters.attendanceRange}
          onValueChange={(value) =>
            onChange({
              attendanceRange: value as StudentFilters["attendanceRange"],
            })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All ranges" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All attendance</SelectItem>
            <SelectItem value="excellent">90% and above</SelectItem>
            <SelectItem value="good">75% – 89%</SelectItem>
            <SelectItem value="at-risk">Below 75%</SelectItem>
          </SelectContent>
        </Select>
      </FilterField>
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="dashboard-label text-xs">{label}</Label>
      {children}
    </div>
  );
}
