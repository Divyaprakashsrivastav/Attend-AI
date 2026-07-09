"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bluetooth,
  CheckCircle2,
  Clock,
  ScanFace,
  UserX,
} from "lucide-react";

import { StudentAvatar } from "@/components/students/student-avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatSessionDate,
  STATUS_LABELS,
} from "@/lib/attendance-history/utils";
import { cn } from "@/lib/utils";
import type {
  AttendanceHistorySort,
  AttendanceHistorySortField,
  AttendanceRecord,
  AttendanceStatus,
} from "@/types/attendance-history";

interface AttendanceHistoryTableProps {
  records: AttendanceRecord[];
  sort: AttendanceHistorySort;
  onSort: (field: AttendanceHistorySortField) => void;
}

const statusStyles: Record<
  AttendanceStatus,
  { style: string; icon: React.ComponentType<{ className?: string }> }
> = {
  present: {
    style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    icon: CheckCircle2,
  },
  absent: {
    style: "border-rose-500/20 bg-rose-500/10 text-rose-400",
    icon: UserX,
  },
  late: {
    style: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    icon: Clock,
  },
  "proxy-suspicion": {
    style: "border-fuchsia-500/20 bg-fuchsia-500/10 text-fuchsia-400",
    icon: AlertTriangle,
  },
};

const verificationLabels = {
  "face+ble": "Face + BLE",
  ble: "BLE",
  manual: "Manual",
  none: "—",
} as const;

export function AttendanceHistoryTable({
  records,
  sort,
  onSort,
}: AttendanceHistoryTableProps) {
  if (records.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/10 py-16 text-center">
        <p className="text-sm font-medium">No attendance records found</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try adjusting your filters or date range
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-transparent">
            <SortableHead
              label="Student"
              field="studentName"
              sort={sort}
              onSort={onSort}
            />
            <SortableHead
              label="Class"
              field="className"
              sort={sort}
              onSort={onSort}
              className="hidden md:table-cell"
            />
            <SortableHead
              label="Date"
              field="sessionDate"
              sort={sort}
              onSort={onSort}
            />
            <SortableHead
              label="Check-in"
              field="checkInTime"
              sort={sort}
              onSort={onSort}
              className="hidden sm:table-cell"
            />
            <SortableHead
              label="Status"
              field="status"
              sort={sort}
              onSort={onSort}
            />
            <TableHead className="hidden text-muted-foreground lg:table-cell">
              Verification
            </TableHead>
            <TableHead className="hidden text-muted-foreground xl:table-cell">
              Proxy score
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const status = statusStyles[record.status];
            const StatusIcon = status.icon;

            return (
              <TableRow
                key={record.id}
                className={cn(
                  "border-white/10 hover:bg-white/[0.03]",
                  record.status === "proxy-suspicion" &&
                    "bg-fuchsia-500/[0.03]",
                  record.status === "absent" && "bg-rose-500/[0.02]",
                )}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <StudentAvatar
                      student={{
                        name: record.studentName,
                        photoUrl: record.photoUrl,
                      }}
                      size="sm"
                      showStatus
                      status={
                        record.status === "present" || record.status === "late"
                          ? "active"
                          : "inactive"
                      }
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {record.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {record.rollNumber}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {record.classCode}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {record.className}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-[120px]">
                    <p className="text-sm">
                      {formatSessionDate(record.sessionDate)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {record.sessionTime}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm sm:table-cell">
                  {record.checkInTime ?? (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn("gap-1 capitalize", status.style)}
                  >
                    <StatusIcon className="size-3" />
                    {STATUS_LABELS[record.status]}
                  </Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    {record.verificationMethod === "face+ble" && (
                      <ScanFace className="size-3 text-fuchsia-400" />
                    )}
                    {record.verificationMethod === "ble" && (
                      <Bluetooth className="size-3 text-cyan-400" />
                    )}
                    {verificationLabels[record.verificationMethod]}
                  </span>
                </TableCell>
                <TableCell className="hidden xl:table-cell">
                  {record.proxyScore !== null ? (
                    <span
                      className={cn(
                        "text-xs font-medium tabular-nums",
                        record.proxyScore >= 70
                          ? "text-fuchsia-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {record.proxyScore}%
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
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
  field: AttendanceHistorySortField;
  sort: AttendanceHistorySort;
  onSort: (field: AttendanceHistorySortField) => void;
  className?: string;
}) {
  const isActive = sort.field === field;
  const Icon = !isActive
    ? ArrowUpDown
    : sort.direction === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <TableHead className={cn("text-muted-foreground", className)}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        {label}
        <Icon className="size-3.5 opacity-70" />
      </button>
    </TableHead>
  );
}
