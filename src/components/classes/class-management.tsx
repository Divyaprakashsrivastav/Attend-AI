"use client";

import { BookOpen, CalendarDays, Users } from "lucide-react";
import { useRouter } from "next/navigation";

import { DashboardCard, DashboardStatCard } from "@/components/dashboard";
import { AssignClassroomModal } from "@/components/classes/assign-classroom-modal";
import { AssignScheduleModal } from "@/components/classes/assign-schedule-modal";
import { AssignSubjectsModal } from "@/components/classes/assign-subjects-modal";
import { ClassCalendarView } from "@/components/classes/class-calendar-view";
import { ClassCardsView } from "@/components/classes/class-cards-view";
import { ClassFormModal } from "@/components/classes/class-form-modal";
import { ClassTableView } from "@/components/classes/class-table-view";
import { ClassesEmptyState } from "@/components/classes/classes-empty-state";
import { ClassesSkeleton } from "@/components/classes/classes-skeleton";
import { ClassesToolbar } from "@/components/classes/classes-toolbar";
import { DeleteClassDialog } from "@/components/classes/delete-class-dialog";
import { useClassManagement } from "@/hooks/use-class-management";

export function ClassManagement() {
  const mgmt = useClassManagement();
  const router = useRouter();
  const hasFilters = mgmt.search !== "" || mgmt.statusFilter !== "all";

  const assignmentHandlers = {
    onEdit: mgmt.openEditForm,
    onDelete: mgmt.requestDelete,
    onAssignStudents: (cls: { id: string }) =>
      router.push(`/teacher/classes/${cls.id}/students`),
    onAssignSubjects: mgmt.setAssignSubjectsClass,
    onAssignSchedule: mgmt.setAssignScheduleClass,
    onAssignClassroom: mgmt.setAssignClassroomClass,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardStatCard
          label="Total classes"
          value={mgmt.allClasses.length}
          icon={BookOpen}
          description="Across all departments"
          delay={0}
        />
        <DashboardStatCard
          label="Active classes"
          value={mgmt.activeCount}
          change={`${Math.round((mgmt.activeCount / Math.max(mgmt.allClasses.length, 1)) * 100)}%`}
          trend="up"
          description="Currently running"
          delay={0.05}
        />
        <div className="sm:col-span-2 xl:col-span-1">
          <DashboardStatCard
            label="Enrolled students"
            value={mgmt.totalEnrolled}
            icon={Users}
            description="Total assignments"
            delay={0.1}
          />
        </div>
      </div>

      <DashboardCard
        title="Class management"
        description="Create classes and assign students, subjects, schedules, and rooms"
        delay={0.15}
        action={
          mgmt.viewMode === "calendar" ? (
            <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <CalendarDays className="size-3.5" />
              Weekly timetable
            </span>
          ) : undefined
        }
      >
        <div className="space-y-4">
          <ClassesToolbar
            search={mgmt.search}
            onSearchChange={mgmt.setSearch}
            statusFilter={mgmt.statusFilter}
            onStatusFilterChange={mgmt.setStatusFilter}
            viewMode={mgmt.viewMode}
            onViewModeChange={mgmt.setViewMode}
            totalCount={mgmt.classes.length}
            onCreate={mgmt.openCreateForm}
          />

          {mgmt.isLoading ? (
            <ClassesSkeleton viewMode={mgmt.viewMode} />
          ) : mgmt.classes.length === 0 ? (
            <ClassesEmptyState
              hasFilters={hasFilters}
              onCreate={mgmt.openCreateForm}
              onClearFilters={() => {
                mgmt.setSearch("");
                mgmt.setStatusFilter("all");
              }}
            />
          ) : mgmt.viewMode === "cards" ? (
            <ClassCardsView
              classes={mgmt.classes}
              getClassroom={mgmt.getClassroom}
              subjects={mgmt.subjects}
              {...assignmentHandlers}
            />
          ) : mgmt.viewMode === "table" ? (
            <ClassTableView
              classes={mgmt.classes}
              getClassroom={mgmt.getClassroom}
              {...assignmentHandlers}
            />
          ) : (
            <ClassCalendarView
              classes={mgmt.classes}
              getSubject={mgmt.getSubject}
            />
          )}
        </div>
      </DashboardCard>

      <ClassFormModal
        open={mgmt.isFormOpen}
        cls={mgmt.formClass}
        onClose={mgmt.closeForm}
        onSave={mgmt.saveClass}
      />

      <DeleteClassDialog
        target={mgmt.deleteTarget}
        onConfirm={mgmt.confirmDelete}
        onCancel={mgmt.cancelDelete}
      />

      <AssignSubjectsModal
        cls={mgmt.assignSubjectsClass}
        subjects={mgmt.subjects}
        onClose={() => mgmt.setAssignSubjectsClass(null)}
        onSave={mgmt.assignSubjects}
      />

      <AssignScheduleModal
        cls={mgmt.assignScheduleClass}
        subjects={mgmt.subjects}
        onClose={() => mgmt.setAssignScheduleClass(null)}
        onSave={mgmt.assignSchedule}
      />

      <AssignClassroomModal
        cls={mgmt.assignClassroomClass}
        classrooms={mgmt.classrooms}
        onClose={() => mgmt.setAssignClassroomClass(null)}
        onSave={mgmt.assignClassroom}
      />
    </div>
  );
}
