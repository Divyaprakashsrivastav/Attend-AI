"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardCheck,
  FileSearch,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { AssignmentFormModal } from "@/components/assignments/assignment-form-modal";
import { DashboardCard, DashboardStatCard } from "@/components/dashboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataEmptyState } from "@/components/ui/data-empty-state";
import {
  useAssignmentSubmissions,
  useCreateAssignment,
  useDeleteAssignment,
  useTeacherAssignments,
  useUpdateAssignment,
} from "@/hooks/use-assignments";
import { useClasses } from "@/hooks/use-classes";
import type {
  AssignmentFormValues,
  AssignmentSubmission,
  TeacherAssignment,
} from "@/types/assignments";

function formatDate(value: string | null) {
  if (!value) return "No deadline";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function AssignmentsManagementPage() {
  const assignmentsQuery = useTeacherAssignments();
  const classesQuery = useClasses();
  const createAssignment = useCreateAssignment();
  const updateAssignment = useUpdateAssignment();
  const deleteAssignment = useDeleteAssignment();

  const assignments = assignmentsQuery.data ?? [];
  const classes = classesQuery.data ?? [];
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    string | null
  >(null);
  const [editingAssignment, setEditingAssignment] =
    useState<TeacherAssignment | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    if (!assignments.length) {
      setSelectedAssignmentId(null);
      return;
    }
    if (
      !selectedAssignmentId ||
      !assignments.some((item) => item.id === selectedAssignmentId)
    ) {
      setSelectedAssignmentId(assignments[0]?.id ?? null);
    }
  }, [assignments, selectedAssignmentId]);

  const selectedAssignment = useMemo(
    () => assignments.find((item) => item.id === selectedAssignmentId) ?? null,
    [assignments, selectedAssignmentId],
  );

  const submissionsQuery = useAssignmentSubmissions(
    selectedAssignment?.id ?? null,
  );
  const submissionPayload = submissionsQuery.data;
  const submissions = submissionPayload?.submissions ?? [];

  const totalAssignments = assignments.length;
  const totalReviewed = assignments.reduce(
    (sum, item) => sum + item.analyzed_submissions,
    0,
  );
  const totalFlagged = assignments.reduce(
    (sum, item) => sum + item.flagged_submissions,
    0,
  );

  async function handleSave(values: AssignmentFormValues) {
    try {
      if (!classes.length) {
        toast.error("Create a class before adding assignments");
        return;
      }
      if (editingAssignment) {
        await updateAssignment.mutateAsync({
          assignmentId: editingAssignment.id,
          values,
        });
        toast.success("Assignment updated");
      } else {
        const created = await createAssignment.mutateAsync(values);
        setSelectedAssignmentId(created.id);
        toast.success("Assignment created");
      }
      setIsFormOpen(false);
      setEditingAssignment(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save assignment",
      );
    }
  }

  async function handleDelete(assignment: TeacherAssignment) {
    const confirmed = window.confirm(
      `Delete "${assignment.title}" and all submissions?`,
    );
    if (!confirmed) return;

    try {
      await deleteAssignment.mutateAsync(assignment.id);
      toast.success("Assignment deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete assignment",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardStatCard
          label="Assignments"
          value={totalAssignments}
          icon={ClipboardCheck}
          description="Published and draft coursework"
        />
        <DashboardStatCard
          label="Reviewed submissions"
          value={totalReviewed}
          icon={Sparkles}
          description="OCR and analysis completed"
        />
        <DashboardStatCard
          label="Flagged for review"
          value={totalFlagged}
          icon={AlertTriangle}
          description="Duplicate or page-integrity concerns"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_1.35fr]">
        <DashboardCard
          title="Assignments"
          description="Create, publish, and manage class assignments."
          action={
            <Button
              onClick={() => {
                setEditingAssignment(null);
                setIsFormOpen(true);
              }}
              disabled={!classes.length}
            >
              <Plus className="size-4" />
              New assignment
            </Button>
          }
        >
          {assignmentsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">
              Loading assignments...
            </p>
          ) : !classes.length ? (
            <DataEmptyState
              title="Create a class first"
              description="Assignments can only be published inside an existing class."
            />
          ) : assignments.length === 0 ? (
            <DataEmptyState
              title="No assignments yet"
              description="Create your first assignment to start collecting handwritten submissions."
            />
          ) : (
            <div className="space-y-3">
              {assignments.map((assignment) => {
                const selected = assignment.id === selectedAssignmentId;
                return (
                  <button
                    key={assignment.id}
                    type="button"
                    onClick={() => setSelectedAssignmentId(assignment.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-violet-400/60 bg-violet-500/10"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-white">
                            {assignment.title}
                          </p>
                          <Badge
                            className={statusClassName(assignment.status)}
                            variant="outline"
                          >
                            {assignment.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {assignment.class_name} ({assignment.class_code})
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Due {formatDate(assignment.due_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditingAssignment(assignment);
                            setIsFormOpen(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleDelete(assignment);
                          }}
                        >
                          <Trash2 className="size-4 text-red-300" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <Metric
                        label="Submissions"
                        value={assignment.total_submissions}
                      />
                      <Metric
                        label="Reviewed"
                        value={assignment.analyzed_submissions}
                      />
                      <Metric
                        label="Flagged"
                        value={assignment.flagged_submissions}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Teacher Review Dashboard"
          description="Inspect OCR text, similarity flags, and blank or missing page signals."
          action={
            selectedAssignment ? (
              <Badge variant="gradient">
                Threshold{" "}
                {Math.round(selectedAssignment.similarity_threshold * 100)}%
              </Badge>
            ) : undefined
          }
        >
          {!selectedAssignment ? (
            <DataEmptyState
              title="Select an assignment"
              description="Choose an assignment from the left to review student submissions."
              icon={FileSearch}
            />
          ) : submissionsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">
              Loading submissions...
            </p>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-white">
                      {selectedAssignment.title}
                    </h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selectedAssignment.description ||
                        "No description provided."}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>Due {formatDate(selectedAssignment.due_at)}</p>
                    <p>Max points: {selectedAssignment.max_points ?? "N/A"}</p>
                  </div>
                </div>
                {selectedAssignment.instructions ? (
                  <p className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-muted-foreground">
                    {selectedAssignment.instructions}
                  </p>
                ) : null}
              </div>

              {submissions.length === 0 ? (
                <DataEmptyState
                  title="No submissions yet"
                  description="Student uploads will appear here with OCR text and AI analysis."
                />
              ) : (
                <div className="space-y-3">
                  {submissions.map((submission) => (
                    <SubmissionCard
                      key={submission.id}
                      submission={submission}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </DashboardCard>
      </div>

      <AssignmentFormModal
        open={isFormOpen}
        assignment={editingAssignment}
        classes={classes}
        onClose={() => {
          setIsFormOpen(false);
          setEditingAssignment(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function SubmissionCard({ submission }: { submission: AssignmentSubmission }) {
  const analysis = submission.analysis;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-white">
              {submission.student_name}
            </p>
            <Badge
              className={statusClassName(submission.status)}
              variant="outline"
            >
              {submission.status}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {submission.roll_number} • Submitted{" "}
            {formatDate(submission.submitted_at)}
          </p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>Attempt {submission.attempt_count}</p>
          <p>{submission.page_count} page(s)</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Metric
          label="Similarity"
          value={Math.round((analysis?.similarity_score ?? 0) * 100)}
        />
        <Metric
          label="Confidence"
          value={Math.round((analysis?.confidence ?? 0) * 100)}
        />
        <Metric label="Blank pages" value={analysis?.blank_page_count ?? 0} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.1fr]">
        <div className="rounded-xl border border-white/10 bg-black/20 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            AI report
          </p>
          <p className="text-sm text-muted-foreground">
            {analysis?.ai_report || "Analysis is still processing."}
          </p>
          {analysis?.similarity_matches.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {analysis.similarity_matches.slice(0, 3).map((match) => (
                <Badge key={match.submission_id} variant="gradient">
                  {match.student_name} {Math.round(match.score * 100)}%
                </Badge>
              ))}
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-white/10 bg-black/20 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            OCR preview
          </p>
          <p className="line-clamp-6 whitespace-pre-wrap text-sm text-muted-foreground">
            {analysis?.ocr_text || "No OCR text extracted yet."}
          </p>
        </div>
      </div>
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
    case "CLOSED":
      return "border-slate-500/30 bg-slate-500/10 text-slate-300";
    case "PROCESSING":
      return "border-sky-500/30 bg-sky-500/10 text-sky-300";
    default:
      return "border-white/10 bg-white/5 text-muted-foreground";
  }
}
