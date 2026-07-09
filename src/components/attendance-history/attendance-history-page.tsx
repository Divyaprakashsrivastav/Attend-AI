"use client";

import { ClipboardList } from "lucide-react";

import { AttendanceHistoryCharts } from "@/components/attendance-history/attendance-history-charts";
import { AttendanceHistoryFiltersPanel } from "@/components/attendance-history/attendance-history-filters";
import { AttendanceHistoryPagination } from "@/components/attendance-history/attendance-history-pagination";
import { AttendanceHistorySkeleton } from "@/components/attendance-history/attendance-history-skeleton";
import { AttendanceHistoryStatCards } from "@/components/attendance-history/attendance-history-stat-cards";
import { AttendanceHistoryTable } from "@/components/attendance-history/attendance-history-table";
import { AttendanceHistoryTimeline } from "@/components/attendance-history/attendance-history-timeline";
import { AttendanceHistoryToolbar } from "@/components/attendance-history/attendance-history-toolbar";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { useAttendanceHistory } from "@/hooks/use-attendance-history";

export function AttendanceHistoryPage() {
  const history = useAttendanceHistory();

  if (history.isLoading) {
    return <AttendanceHistorySkeleton />;
  }

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <ClipboardList className="size-5 text-violet-400" />
            <h1 className="dashboard-heading text-2xl md:text-3xl">
              Attendance History
            </h1>
          </div>
          <p className="dashboard-subheading">
            Browse permanent attendance records, inspect closed sessions, and
            export compliance reports
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {history.allFilteredRecords.length} records in view
        </p>
      </div>

      <AttendanceHistoryStatCards stats={history.stats} />

      <AttendanceHistoryToolbar
        search={history.filters.search}
        onSearchChange={(value) => history.updateFilters({ search: value })}
        showFilters={history.showFilters}
        onToggleFilters={() => history.setShowFilters((prev) => !prev)}
        hasActiveFilters={history.hasActiveFilters}
        totalCount={history.totalCount}
        onExportCsv={history.exportCsv}
        onExportPdf={history.exportPdf}
      />

      {history.showFilters && (
        <AttendanceHistoryFiltersPanel
          filters={history.filters}
          classOptions={history.classOptions}
          subjectOptions={history.subjectOptions}
          studentOptions={history.studentOptions}
          onChange={history.updateFilters}
          onReset={history.resetFilters}
          hasActiveFilters={history.hasActiveFilters}
        />
      )}

      <AttendanceHistoryCharts
        chartData={history.chartData}
        stats={history.stats}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Attendance records"
          description="Sortable table with verification and proxy scores"
          className="xl:col-span-2"
        >
          <AttendanceHistoryTable
            records={history.records}
            sort={history.sort}
            onSort={history.toggleSort}
          />
          <AttendanceHistoryPagination
            page={history.page}
            pageSize={history.pageSize}
            totalCount={history.totalCount}
            totalPages={history.totalPages}
            onPageChange={history.setPage}
            onPageSizeChange={(size) => {
              history.setPageSize(size);
              history.setPage(1);
            }}
          />
        </DashboardCard>

        <div className="space-y-6">
          <AttendanceHistoryTimeline
            sessions={history.timelineSessions}
            selectedSessionId={history.selectedSessionId}
            onSelectSession={history.setSelectedSessionId}
          />
          <DashboardCard
            title="Session details"
            description="Select a session from the timeline to inspect the finalized report"
          >
            {!history.selectedSessionId ? (
              <p className="text-sm text-muted-foreground">
                Pick a session from the timeline to view the class, subject,
                teacher, and final attendance totals.
              </p>
            ) : history.isSessionReportLoading ? (
              <p className="text-sm text-muted-foreground">
                Loading session report...
              </p>
            ) : history.sessionReport ? (
              <div className="space-y-3 text-sm">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xs text-muted-foreground">Class</p>
                    <p className="font-medium">
                      {history.sessionReport.summary.class_name} (
                      {history.sessionReport.summary.class_code})
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xs text-muted-foreground">Subject</p>
                    <p className="font-medium">
                      {history.sessionReport.summary.subject_name}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xs text-muted-foreground">Teacher</p>
                    <p className="font-medium">
                      {history.sessionReport.summary.teacher_name}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xs text-muted-foreground">Attendance</p>
                    <p className="font-medium">
                      {history.sessionReport.summary.present_count}/
                      {history.sessionReport.summary.expected_count} present (
                      {history.sessionReport.summary.attendance_percentage}%)
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Session details could not be loaded.
              </p>
            )}
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
