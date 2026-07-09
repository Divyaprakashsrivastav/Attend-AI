"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AttendanceHistoryFilters } from "@/types/attendance-history";

interface ClassOption {
  id: string;
  label: string;
}

interface AttendanceHistoryFiltersPanelProps {
  filters: AttendanceHistoryFilters;
  classOptions: ClassOption[];
  subjectOptions: ClassOption[];
  studentOptions: ClassOption[];
  onChange: (patch: Partial<AttendanceHistoryFilters>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  className?: string;
}

export function AttendanceHistoryFiltersPanel({
  filters,
  classOptions,
  subjectOptions,
  studentOptions,
  onChange,
  onReset,
  hasActiveFilters,
  className,
}: AttendanceHistoryFiltersPanelProps) {
  return (
    <div
      className={cn(
        "grid gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
        className,
      )}
    >
      <div className="flex items-center justify-between sm:col-span-2 lg:col-span-3 xl:col-span-6">
        <span className="text-sm font-medium">Filter records</span>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-7 gap-1 text-xs"
          >
            <X className="size-3" />
            Clear all
          </Button>
        )}
      </div>

      <FilterField label="Class">
        <Select
          value={filters.classId}
          onValueChange={(value) => onChange({ classId: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All classes</SelectItem>
            {classOptions.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Subject">
        <Select
          value={filters.subjectId}
          onValueChange={(value) => onChange({ subjectId: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All subjects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All subjects</SelectItem>
            {subjectOptions.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Student">
        <Select
          value={filters.studentId}
          onValueChange={(value) => onChange({ studentId: value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All students" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All students</SelectItem>
            {studentOptions.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="From date">
        <Input
          type="date"
          value={filters.dateFrom}
          onChange={(event) => onChange({ dateFrom: event.target.value })}
          className="border-white/10 bg-white/[0.03]"
        />
      </FilterField>

      <FilterField label="To date">
        <Input
          type="date"
          value={filters.dateTo}
          onChange={(event) => onChange({ dateTo: event.target.value })}
          className="border-white/10 bg-white/[0.03]"
        />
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
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
