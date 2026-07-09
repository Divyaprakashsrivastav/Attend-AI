"use client";

import { useRef } from "react";
import {
  Download,
  Filter,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface StudentsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  hasActiveFilters: boolean;
  onAddStudent: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
  totalCount: number;
  className?: string;
}

export function StudentsToolbar({
  search,
  onSearchChange,
  showFilters,
  onToggleFilters,
  hasActiveFilters,
  onAddStudent,
  onImport,
  onExport,
  totalCount,
  className,
}: StudentsToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1 lg:max-w-md">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by name, email, roll number..."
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

          <Button variant="outline" size="sm" onClick={onExport}>
            <Download className="size-4" />
            <span className="hidden sm:inline">Export</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" />
            <span className="hidden sm:inline">Import</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImport(file);
              event.target.value = "";
            }}
          />

          <Button size="sm" onClick={onAddStudent}>
            <Plus className="size-4" />
            Add student
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Filter className="size-3.5" />
        <span>
          Showing{" "}
          <span className="font-medium text-foreground">{totalCount}</span>{" "}
          students
        </span>
        {showFilters && hasActiveFilters && (
          <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-violet-300">
            Filtered
          </span>
        )}
      </div>
    </div>
  );
}
