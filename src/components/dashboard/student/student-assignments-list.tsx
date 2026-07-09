"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Clock3, FileUp, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { StudentAssignmentUploadModal } from "@/components/assignments/student-assignment-upload-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import {
  useStudentAssignments,
  useSubmitAssignment,
} from "@/hooks/use-assignments";
import type { StudentAssignment } from "@/types/assignments";

function formatDate(value: string | null) {
  if (!value) return "No deadline";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function StudentAssignmentsList() {
  const assignmentsQuery = useStudentAssignments();
  const submitAssignment = useSubmitAssignment();
  const [selectedAssignment, setSelectedAssignment] =
    useState<StudentAssignment | null>(null);
  const [progress, setProgress] = useState(0);

  const assignments = assignmentsQuery.data ?? [];
  const submittedCount = useMemo(
    () => assignments.filter((assignment) => assignment.submission).length,
    [assignments],
  );

  async function handleSubmit(files: File[], notes: string) {
    if (!selectedAssignment) return;

    try {
      setProgress(0);
      await submitAssignment.mutateAsync({
        assignmentId: selectedAssignment.id,
        files,
        notes,
        onProgress: setProgress,
      });
      toast.success("Assignment uploaded and analyzed");
      setSelectedAssignment(null);
      setProgress(0);
    } catch (error) {
      setProgress(0);
      toast.error(error instanceof Error ? error.message : "Upload failed");
    }
  }

  if (assignmentsQuery.isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading assignments...</p>
    );
  }

  if (assignments.length === 0) {
    return (
      <DataEmptyState
        title="No assignments"
        description="Assignments from your instructors will appear here when they are published."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatPill icon={FileUp} label="Total" value={assignments.length} />
        <StatPill icon={Sparkles} label="Submitted" value={submittedCount} />
        <StatPill
          icon={AlertTriangle}
          label="Needs attention"
          value={
            assignments.filter((item) => item.submission?.status === "FLAGGED")
              .length
          }
        />
      </div>

      <div className="space-y-3">
        {assignments.map((assignment) => (
          <div
            key={assignment.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-white">
                    {assignment.title}
                  </h4>
                  <Badge
                    className={statusClassName(assignment.status)}
                    variant="outline"
                  >
                    {assignment.status}
                  </Badge>
                  {assignment.submission ? (
                    <Badge
                      className={statusClassName(assignment.submission.status)}
                      variant="outline"
                    >
                      {assignment.submission.status}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {assignment.class_name} ({assignment.class_code}) •{" "}
                  {assignment.teacher_name}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {assignment.description || "No description provided."}
                </p>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div className="inline-flex items-center gap-1">
                  <Clock3 className="size-3.5" />
                  {formatDate(assignment.due_at)}
                </div>
                {assignment.submission ? (
                  <p className="mt-1">
                    Attempt {assignment.submission.attempt_count} •{" "}
                    {assignment.submission.page_count} page(s)
                  </p>
                ) : null}
              </div>
            </div>

            {assignment.instructions ? (
              <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-muted-foreground">
                {assignment.instructions}
              </div>
            ) : null}

            {assignment.submission?.analysis ? (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <InsightCard
                  label="Similarity"
                  value={`${Math.round(assignment.submission.analysis.similarity_score * 100)}%`}
                />
                <InsightCard
                  label="OCR confidence"
                  value={`${Math.round(assignment.submission.analysis.ocr_confidence * 100)}%`}
                />
                <InsightCard
                  label="Blank pages"
                  value={String(
                    assignment.submission.analysis.blank_page_count,
                  )}
                />
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                {assignment.submission
                  ? `Last submitted ${formatDate(assignment.submission.submitted_at)}`
                  : "Not submitted yet"}
              </div>
              <Button
                type="button"
                onClick={() => setSelectedAssignment(assignment)}
                disabled={
                  !assignment.can_resubmit || submitAssignment.isPending
                }
              >
                {assignment.submission ? "Resubmit" : "Upload files"}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <StudentAssignmentUploadModal
        open={Boolean(selectedAssignment)}
        assignment={selectedAssignment}
        isSubmitting={submitAssignment.isPending}
        progress={progress}
        onClose={() => {
          if (submitAssignment.isPending) return;
          setSelectedAssignment(null);
          setProgress(0);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

function StatPill({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock3;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function InsightCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function statusClassName(status: string) {
  switch (status) {
    case "PUBLISHED":
    case "ANALYZED":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "FLAGGED":
    case "FAILED":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "PROCESSING":
      return "border-sky-500/30 bg-sky-500/10 text-sky-300";
    case "CLOSED":
      return "border-slate-500/30 bg-slate-500/10 text-slate-300";
    case "DRAFT":
      return "border-white/10 bg-white/5 text-muted-foreground";
    default:
      return "border-white/10 bg-white/5 text-muted-foreground";
  }
}
