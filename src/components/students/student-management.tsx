"use client";

import { useState } from "react";
import { Users } from "lucide-react";

import { DashboardCard, DashboardStatCard } from "@/components/dashboard";
import { BulkActionsBar } from "@/components/students/bulk-actions-bar";
import { DeleteStudentDialog } from "@/components/students/delete-student-dialog";
import { StudentFormModal } from "@/components/students/student-form-modal";
import { StudentProfileDrawer } from "@/components/students/student-profile-drawer";
import { StudentsDataTable } from "@/components/students/students-data-table";
import { StudentsEmptyState } from "@/components/students/students-empty-state";
import { StudentsFilters } from "@/components/students/students-filters";
import { StudentsPagination } from "@/components/students/students-pagination";
import { StudentsTableSkeleton } from "@/components/students/students-table-skeleton";
import { StudentsToolbar } from "@/components/students/students-toolbar";
import { useStudentManagement } from "@/hooks/use-student-management";

export function StudentManagement() {
  const management = useStudentManagement();
  const [showFilters, setShowFilters] = useState(false);

  const activeCount = management.students.filter(
    (s) => s.status === "active",
  ).length;
  const avgAttendance = Math.round(
    management.students.reduce((sum, s) => sum + s.attendance, 0) /
      Math.max(management.students.length, 1),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardStatCard
          label="Total students"
          value={management.students.length}
          icon={Users}
          description="Enrolled in system"
          delay={0}
        />
        <DashboardStatCard
          label="Active students"
          value={activeCount}
          change={`${Math.round((activeCount / Math.max(management.students.length, 1)) * 100)}%`}
          trend="up"
          description="Currently active"
          delay={0.05}
        />
        <div className="sm:col-span-2 xl:col-span-1">
          <DashboardStatCard
            label="Avg. attendance"
            value={avgAttendance}
            suffix="%"
            trend="neutral"
            description="Across all students"
            delay={0.1}
          />
        </div>
      </div>

      <DashboardCard
        title="Student roster"
        description="Search, filter, and manage enrolled students"
        delay={0.15}
      >
        <div className="space-y-4">
          <StudentsToolbar
            search={management.filters.search}
            onSearchChange={(search) => management.updateFilters({ search })}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters((prev) => !prev)}
            hasActiveFilters={management.hasActiveFilters}
            onAddStudent={management.openAddForm}
            onImport={management.importCsv}
            onExport={() => management.exportCsv("filtered")}
            totalCount={management.totalCount}
          />

          {showFilters && (
            <StudentsFilters
              filters={management.filters}
              onChange={management.updateFilters}
              onReset={management.resetFilters}
              hasActiveFilters={management.hasActiveFilters}
            />
          )}

          <BulkActionsBar
            selectedCount={management.selectedIds.size}
            onClear={management.clearSelection}
            onDelete={management.bulkDelete}
            onExport={() => management.exportCsv("selected")}
          />

          {management.isLoading ? (
            <StudentsTableSkeleton rows={management.pageSize} />
          ) : management.pageStudents.length === 0 ? (
            <StudentsEmptyState
              hasFilters={management.hasActiveFilters}
              onAddStudent={management.openAddForm}
              onResetFilters={management.resetFilters}
            />
          ) : (
            <StudentsDataTable
              students={management.pageStudents}
              sort={management.sort}
              selectedIds={management.selectedIds}
              isAllPageSelected={management.isAllPageSelected}
              isSomePageSelected={management.isSomePageSelected}
              onSort={management.toggleSort}
              onToggleSelect={management.toggleSelect}
              onToggleSelectAll={management.toggleSelectAllPage}
              onViewProfile={management.setProfileStudent}
              onEdit={management.openEditForm}
              onDelete={management.requestDelete}
            />
          )}

          {!management.isLoading && management.totalCount > 0 && (
            <StudentsPagination
              page={management.page}
              pageSize={management.pageSize}
              totalCount={management.totalCount}
              totalPages={management.totalPages}
              onPageChange={management.setPage}
              onPageSizeChange={(size) => {
                management.setPageSize(size);
                management.setPage(1);
              }}
            />
          )}
        </div>
      </DashboardCard>

      <StudentFormModal
        open={management.isFormOpen}
        student={management.formStudent}
        onClose={management.closeForm}
        onSave={management.saveStudent}
      />

      <DeleteStudentDialog
        target={management.deleteTarget}
        onConfirm={management.confirmDelete}
        onCancel={management.cancelDelete}
      />

      <StudentProfileDrawer
        student={management.profileStudent}
        onClose={() => management.setProfileStudent(null)}
        onEdit={(student) => {
          management.setProfileStudent(null);
          management.openEditForm(student);
        }}
        onDelete={(student) => {
          management.setProfileStudent(null);
          management.requestDelete(student);
        }}
      />
    </div>
  );
}
