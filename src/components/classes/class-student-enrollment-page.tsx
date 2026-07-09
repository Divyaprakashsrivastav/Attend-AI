"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ComponentType, Dispatch, SetStateAction } from "react";
import { ArrowLeft, Search, UserMinus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";

import { DashboardCard, DashboardStatCard } from "@/components/dashboard";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAssignedStudents,
  useAssignStudentsToClass,
  useRemoveStudentsFromClass,
  useUnassignedStudents,
} from "@/hooks/use-class-enrollment";
import { useClasses } from "@/hooks/use-classes";
import { DASHBOARD_ROUTES } from "@/constants/dashboard";
import {
  DEFAULT_CLASS_ENROLLMENT_FILTERS,
  type ClassEnrollmentFilters,
  type EnrollmentStudent,
} from "@/types/class-enrollment";

function formatJoinedAt(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ClassStudentEnrollmentPage({ classId }: { classId: string }) {
  const [filters, setFilters] = useState<ClassEnrollmentFilters>(
    DEFAULT_CLASS_ENROLLMENT_FILTERS,
  );
  const [assignedSelected, setAssignedSelected] = useState<Set<string>>(
    new Set(),
  );
  const [unassignedSelected, setUnassignedSelected] = useState<Set<string>>(
    new Set(),
  );

  const classesQuery = useClasses();
  const assignedQuery = useAssignedStudents(classId, filters);
  const unassignedQuery = useUnassignedStudents(classId, filters);
  const assignMutation = useAssignStudentsToClass(classId);
  const removeMutation = useRemoveStudentsFromClass(classId);

  const currentClass = useMemo(
    () => (classesQuery.data ?? []).find((item) => item.id === classId) ?? null,
    [classId, classesQuery.data],
  );

  const assignedStudents = assignedQuery.data ?? [];
  const unassignedStudents = unassignedQuery.data ?? [];

  const departmentOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [...assignedStudents, ...unassignedStudents]
            .map((student) => student.department)
            .filter(Boolean),
        ),
      )
        .map((value) => value as string)
        .sort(),
    [assignedStudents, unassignedStudents],
  );

  const semesterOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [...assignedStudents, ...unassignedStudents]
            .map((student) => student.semester)
            .filter((value): value is number => value !== null),
        ),
      ).sort((a, b) => a - b),
    [assignedStudents, unassignedStudents],
  );

  const sectionOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [...assignedStudents, ...unassignedStudents]
            .map((student) => student.section)
            .filter(Boolean),
        ),
      )
        .map((value) => value as string)
        .sort(),
    [assignedStudents, unassignedStudents],
  );

  const isLoading =
    classesQuery.isLoading ||
    assignedQuery.isLoading ||
    unassignedQuery.isLoading;
  const error =
    classesQuery.error ?? assignedQuery.error ?? unassignedQuery.error ?? null;

  const totalAssigned =
    currentClass?.studentIds.length ?? assignedStudents.length;

  const updateFilter = <K extends keyof ClassEnrollmentFilters>(
    key: K,
    value: ClassEnrollmentFilters[K],
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setAssignedSelected(new Set());
    setUnassignedSelected(new Set());
  };

  const toggleSelected = (
    id: string,
    selected: Set<string>,
    setter: Dispatch<SetStateAction<Set<string>>>,
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (
    rows: EnrollmentStudent[],
    selected: Set<string>,
    setter: Dispatch<SetStateAction<Set<string>>>,
  ) => {
    const allSelected =
      rows.length > 0 && rows.every((student) => selected.has(student.id));
    setter((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        rows.forEach((student) => next.delete(student.id));
      } else {
        rows.forEach((student) => next.add(student.id));
      }
      return next;
    });
  };

  const assignSelected = async () => {
    const studentIds = Array.from(unassignedSelected);
    if (studentIds.length === 0) return;
    try {
      await assignMutation.mutateAsync(studentIds);
      toast.success(`${studentIds.length} students assigned`);
      setUnassignedSelected(new Set());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to assign students",
      );
    }
  };

  const removeSelected = async () => {
    const studentIds = Array.from(assignedSelected);
    if (studentIds.length === 0) return;
    try {
      await removeMutation.mutateAsync(studentIds);
      toast.success(`${studentIds.length} students removed`);
      setAssignedSelected(new Set());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove students",
      );
    }
  };

  const removeSingle = async (studentId: string) => {
    try {
      await removeMutation.mutateAsync([studentId]);
      toast.success("Student removed from class");
      setAssignedSelected((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove student",
      );
    }
  };

  const assignSingle = async (studentId: string) => {
    try {
      await assignMutation.mutateAsync([studentId]);
      toast.success("Student assigned to class");
      setUnassignedSelected((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to assign student",
      );
    }
  };

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 -ml-3">
            <Link href={DASHBOARD_ROUTES.classes}>
              <ArrowLeft className="mr-2 size-4" />
              Back to classes
            </Link>
          </Button>
          <h1 className="dashboard-heading text-2xl md:text-3xl">
            {currentClass?.name ?? "Class enrollment"}
          </h1>
          <p className="dashboard-subheading mt-1">
            {currentClass
              ? `${currentClass.code} · Semester ${currentClass.semester}-${currentClass.section}`
              : "Assign and remove students from this class"}
          </p>
        </div>
        {currentClass ? (
          <Badge variant="outline" className="w-fit capitalize">
            {currentClass.status}
          </Badge>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Assigned students"
          value={totalAssigned}
          icon={Users}
          description="Persisted class enrollments"
        />
        <DashboardStatCard
          label="Available students"
          value={unassignedStudents.length}
          icon={UserPlus}
          description="Not yet assigned"
        />
        <DashboardStatCard
          label="Selected to assign"
          value={unassignedSelected.size}
          icon={UserPlus}
          description="Bulk assignment"
        />
        <DashboardStatCard
          label="Selected to remove"
          value={assignedSelected.size}
          icon={UserMinus}
          description="Bulk removal"
        />
      </div>

      <DashboardCard
        title="Student enrollment"
        description="Search and filter the student directory, then assign or remove students in bulk."
      >
        {error ? (
          <DataEmptyState
            title="Unable to load enrollment data"
            description={
              error instanceof Error
                ? error.message
                : "Try refreshing the page."
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={filters.search}
                  onChange={(event) =>
                    updateFilter("search", event.target.value)
                  }
                  placeholder="Search by name, email, or roll number"
                  className="pl-9"
                />
              </div>

              <Select
                value={filters.department}
                onValueChange={(value) => updateFilter("department", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All departments</SelectItem>
                  {departmentOptions.map((department) => (
                    <SelectItem key={department} value={department}>
                      {department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.semester}
                onValueChange={(value) => updateFilter("semester", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All semesters" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All semesters</SelectItem>
                  {semesterOptions.map((semester) => (
                    <SelectItem key={semester} value={String(semester)}>
                      Semester {semester}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.section}
                onValueChange={(value) => updateFilter("section", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All sections</SelectItem>
                  {sectionOptions.map((section) => (
                    <SelectItem key={section} value={section}>
                      Section {section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <StudentPanel
                title="Assigned students"
                description="Students currently enrolled in this class."
                rows={assignedStudents}
                selected={assignedSelected}
                loading={isLoading}
                primaryLabel="Remove selected"
                primaryIcon={UserMinus}
                primaryDisabled={
                  assignedSelected.size === 0 || removeMutation.isPending
                }
                onPrimary={removeSelected}
                onToggle={(id) =>
                  toggleSelected(id, assignedSelected, setAssignedSelected)
                }
                onToggleAll={() =>
                  toggleSelectAll(
                    assignedStudents,
                    assignedSelected,
                    setAssignedSelected,
                  )
                }
                onSingleAction={removeSingle}
                emptyTitle="No students assigned"
                emptyDescription="Assign students from the available list to populate this class roster."
                showJoinedAt
              />

              <StudentPanel
                title="Available students"
                description="Students in the institution who are not assigned to this class."
                rows={unassignedStudents}
                selected={unassignedSelected}
                loading={isLoading}
                primaryLabel="Assign selected"
                primaryIcon={UserPlus}
                primaryDisabled={
                  unassignedSelected.size === 0 || assignMutation.isPending
                }
                onPrimary={assignSelected}
                onToggle={(id) =>
                  toggleSelected(id, unassignedSelected, setUnassignedSelected)
                }
                onToggleAll={() =>
                  toggleSelectAll(
                    unassignedStudents,
                    unassignedSelected,
                    setUnassignedSelected,
                  )
                }
                onSingleAction={assignSingle}
                emptyTitle="No available students"
                emptyDescription="Every student that matches the current filters is already assigned to this class."
              />
            </div>
          </div>
        )}
      </DashboardCard>
    </div>
  );
}

function StudentPanel({
  title,
  description,
  rows,
  selected,
  loading,
  primaryLabel,
  primaryIcon: PrimaryIcon,
  primaryDisabled,
  onPrimary,
  onToggle,
  onToggleAll,
  onSingleAction,
  emptyTitle,
  emptyDescription,
  showJoinedAt = false,
}: {
  title: string;
  description: string;
  rows: EnrollmentStudent[];
  selected: Set<string>;
  loading: boolean;
  primaryLabel: string;
  primaryIcon: ComponentType<{ className?: string }>;
  primaryDisabled: boolean;
  onPrimary: () => void;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onSingleAction: (studentId: string) => Promise<void>;
  emptyTitle: string;
  emptyDescription: string;
  showJoinedAt?: boolean;
}) {
  const allSelected =
    rows.length > 0 && rows.every((student) => selected.has(student.id));

  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/70">
      <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleAll}
            disabled={rows.length === 0}
          >
            {allSelected ? "Clear shown" : "Select shown"}
          </Button>
          <Button size="sm" onClick={onPrimary} disabled={primaryDisabled}>
            <PrimaryIcon className="mr-2 size-4" />
            {primaryLabel}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-4 text-sm text-muted-foreground">
          Loading students…
        </div>
      ) : rows.length === 0 ? (
        <div className="p-4">
          <DataEmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={onToggleAll}
                  />
                </TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Sem / Sec</TableHead>
                {showJoinedAt ? <TableHead>Joined</TableHead> : null}
                <TableHead className="w-28 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((student) => (
                <TableRow key={student.id} className="border-white/10">
                  <TableCell>
                    <Checkbox
                      checked={selected.has(student.id)}
                      onCheckedChange={() => onToggle(student.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{student.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {student.rollNumber} · {student.email}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>{student.department ?? "—"}</TableCell>
                  <TableCell>
                    {student.semester ?? "—"} / {student.section ?? "—"}
                  </TableCell>
                  {showJoinedAt ? (
                    <TableCell>{formatJoinedAt(student.joinedAt)}</TableCell>
                  ) : null}
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void onSingleAction(student.id)}
                    >
                      {primaryLabel.replace(" selected", "")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
