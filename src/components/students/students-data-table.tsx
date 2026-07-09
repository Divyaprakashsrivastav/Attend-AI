"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bluetooth,
  Eye,
  MoreHorizontal,
  Pencil,
  ScanFace,
  Smartphone,
  Trash2,
} from "lucide-react";

import { StudentAvatar } from "@/components/students/student-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Student, StudentSort, StudentSortField } from "@/types/student";

interface StudentsDataTableProps {
  students: Student[];
  sort: StudentSort;
  selectedIds: Set<string>;
  isAllPageSelected: boolean;
  isSomePageSelected: boolean;
  onSort: (field: StudentSortField) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onViewProfile: (student: Student) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

const statusStyles = {
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  inactive: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  suspended: "bg-red-500/15 text-red-400 border-red-500/20",
} as const;

const bluetoothStyles = {
  connected: "text-emerald-400",
  disconnected: "text-zinc-500",
  pairing: "text-amber-400",
} as const;

export function StudentsDataTable({
  students,
  sort,
  selectedIds,
  isAllPageSelected,
  isSomePageSelected,
  onSort,
  onToggleSelect,
  onToggleSelectAll,
  onViewProfile,
  onEdit,
  onDelete,
}: StudentsDataTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-transparent">
            <TableHead className="w-10">
              <Checkbox
                checked={
                  isAllPageSelected
                    ? true
                    : isSomePageSelected
                      ? "indeterminate"
                      : false
                }
                onCheckedChange={onToggleSelectAll}
                aria-label="Select all on page"
              />
            </TableHead>
            <SortableHead
              label="Student"
              field="name"
              sort={sort}
              onSort={onSort}
            />
            <SortableHead
              label="Roll No."
              field="rollNumber"
              sort={sort}
              onSort={onSort}
              className="hidden md:table-cell"
            />
            <SortableHead
              label="Department"
              field="department"
              sort={sort}
              onSort={onSort}
              className="hidden lg:table-cell"
            />
            <SortableHead
              label="Sem"
              field="semester"
              sort={sort}
              onSort={onSort}
              className="hidden sm:table-cell"
            />
            <SortableHead
              label="Sec"
              field="section"
              sort={sort}
              onSort={onSort}
              className="hidden sm:table-cell"
            />
            <SortableHead
              label="Attendance"
              field="attendance"
              sort={sort}
              onSort={onSort}
            />
            <TableHead className="hidden text-muted-foreground xl:table-cell">
              Devices
            </TableHead>
            <SortableHead
              label="Status"
              field="status"
              sort={sort}
              onSort={onSort}
              className="hidden xl:table-cell"
            />
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((student) => (
            <TableRow
              key={student.id}
              data-state={selectedIds.has(student.id) ? "selected" : undefined}
              className={cn(
                "border-white/10 transition-colors hover:bg-white/[0.03]",
                selectedIds.has(student.id) && "bg-violet-500/5",
              )}
            >
              <TableCell>
                <Checkbox
                  checked={selectedIds.has(student.id)}
                  onCheckedChange={() => onToggleSelect(student.id)}
                  aria-label={`Select ${student.name}`}
                />
              </TableCell>
              <TableCell>
                <button
                  type="button"
                  onClick={() => onViewProfile(student)}
                  className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
                >
                  <StudentAvatar
                    student={student}
                    showStatus
                    status={student.status}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{student.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {student.email}
                    </p>
                  </div>
                </button>
              </TableCell>
              <TableCell className="hidden font-mono text-sm md:table-cell">
                {student.rollNumber}
              </TableCell>
              <TableCell className="hidden text-sm lg:table-cell">
                <span className="line-clamp-1">{student.department}</span>
              </TableCell>
              <TableCell className="hidden text-sm sm:table-cell">
                {student.semester}
              </TableCell>
              <TableCell className="hidden text-sm sm:table-cell">
                {student.section}
              </TableCell>
              <TableCell>
                <AttendanceBar value={student.attendance} />
              </TableCell>
              <TableCell className="hidden xl:table-cell">
                <DeviceIndicators student={student} />
              </TableCell>
              <TableCell className="hidden xl:table-cell">
                <Badge
                  variant="outline"
                  className={cn("capitalize", statusStyles[student.status])}
                >
                  {student.status}
                </Badge>
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onViewProfile(student)}>
                      <Eye className="size-4" />
                      View profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(student)}>
                      <Pencil className="size-4" />
                      Edit student
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(student)}
                    >
                      <Trash2 className="size-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SortableHead({
  label,
  field,
  sort,
  onSort,
  className,
}: {
  label: string;
  field: StudentSortField;
  sort: StudentSort;
  onSort: (field: StudentSortField) => void;
  className?: string;
}) {
  const isActive = sort.field === field;

  return (
    <TableHead className={cn("text-muted-foreground", className)}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
      >
        {label}
        {isActive ? (
          sort.direction === "asc" ? (
            <ArrowUp className="size-3.5" />
          ) : (
            <ArrowDown className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-40" />
        )}
      </button>
    </TableHead>
  );
}

function AttendanceBar({ value }: { value: number }) {
  return (
    <div className="flex min-w-[88px] items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            value >= 90
              ? "bg-emerald-500"
              : value >= 75
                ? "bg-amber-500"
                : "bg-red-500",
          )}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs tabular-nums">{value}%</span>
    </div>
  );
}

function DeviceIndicators({ student }: { student: Student }) {
  return (
    <div className="flex items-center gap-2">
      <Indicator
        icon={Bluetooth}
        active={student.bluetoothStatus === "connected"}
        label={`Bluetooth ${student.bluetoothStatus}`}
        className={bluetoothStyles[student.bluetoothStatus]}
      />
      <Indicator
        icon={ScanFace}
        active={student.faceRegistered}
        label={
          student.faceRegistered ? "Face registered" : "Face not registered"
        }
      />
      <Indicator
        icon={Smartphone}
        active={student.deviceRegistered}
        label={
          student.deviceRegistered
            ? "Device registered"
            : "Device not registered"
        }
      />
    </div>
  );
}

function Indicator({
  icon: Icon,
  active,
  label,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  label: string;
  className?: string;
}) {
  return (
    <span
      title={label}
      className={cn(
        "flex size-7 items-center justify-center rounded-md border border-white/10",
        active ? "bg-white/5 text-emerald-400" : "bg-transparent text-zinc-600",
        className,
      )}
    >
      <Icon className="size-3.5" />
    </span>
  );
}
