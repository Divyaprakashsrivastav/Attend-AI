"use client";

import {
  FileDown,
  FileSpreadsheet,
  Filter,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface AttendanceHistoryToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  hasActiveFilters: boolean;
  totalCount: number;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function AttendanceHistoryToolbar({
  search,
  onSearchChange,
  showFilters,
  onToggleFilters,
  hasActiveFilters,
  totalCount,
  onExportCsv,
  onExportPdf,
}: AttendanceHistoryToolbarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1 lg:max-w-md">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search student, roll number, class, subject..."
            className="border-white/10 bg-white/[0.03] pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleFilters}
            className={cn(
              hasActiveFilters && "border-violet-500/40 bg-violet-500/10",
            )}
          >
            <SlidersHorizontal className="size-4" />
            <span className="hidden sm:inline">Filters</span>
            {hasActiveFilters && (
              <span className="ml-1 size-1.5 rounded-full bg-violet-400" />
            )}
          </Button>

          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="size-4" />
            <span className="hidden sm:inline">Export Excel</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onExportPdf}>
            <FileDown className="size-4" />
            <span className="hidden sm:inline">Export PDF</span>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Filter className="size-3.5" />
        <span>
          <span className="font-medium text-foreground">{totalCount}</span>{" "}
          attendance records
          {showFilters && hasActiveFilters && (
            <span className="ml-2 rounded-full bg-violet-500/15 px-2 py-0.5 text-violet-300">
              Filtered
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
