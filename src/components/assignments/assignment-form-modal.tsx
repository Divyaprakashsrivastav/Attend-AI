"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ClassItem } from "@/types/class";
import type {
  AssignmentFormValues,
  TeacherAssignment,
} from "@/types/assignments";
import { DEFAULT_ASSIGNMENT_FORM } from "@/types/assignments";

interface AssignmentFormModalProps {
  open: boolean;
  assignment: TeacherAssignment | null;
  classes: ClassItem[];
  onClose: () => void;
  onSave: (values: AssignmentFormValues) => void;
}

export function AssignmentFormModal({
  open,
  assignment,
  classes,
  onClose,
  onSave,
}: AssignmentFormModalProps) {
  const [values, setValues] = useState<AssignmentFormValues>(
    DEFAULT_ASSIGNMENT_FORM,
  );
  const isEditing = Boolean(assignment);

  useEffect(() => {
    if (!open) return;
    if (assignment) {
      setValues({
        course_id: assignment.course_id,
        title: assignment.title,
        description: assignment.description ?? "",
        instructions: assignment.instructions ?? "",
        due_at: assignment.due_at ? assignment.due_at.slice(0, 16) : "",
        status: assignment.status,
        similarity_threshold: assignment.similarity_threshold,
        max_points: assignment.max_points ? String(assignment.max_points) : "",
      });
      return;
    }

    setValues({
      ...DEFAULT_ASSIGNMENT_FORM,
      course_id: classes[0]?.id ?? "",
    });
  }, [assignment, classes, open]);

  const update = <K extends keyof AssignmentFormValues>(
    key: K,
    value: AssignmentFormValues[K],
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave(values);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-zinc-900 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit assignment" : "Create assignment"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Adjust the deadline, instructions, and similarity threshold."
              : "Publish a new assignment for one of your classes."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Class" required>
            <Select
              value={values.course_id}
              onValueChange={(value) => update("course_id", value)}
              disabled={isEditing}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required>
              <Input
                value={values.title}
                onChange={(event) => update("title", event.target.value)}
                placeholder="Week 3 handwritten assignment"
                required
              />
            </Field>
            <Field label="Max points">
              <Input
                type="number"
                min={0}
                value={values.max_points}
                onChange={(event) => update("max_points", event.target.value)}
                placeholder="100"
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={3}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              className={cn(
                "w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30",
              )}
              placeholder="Short overview shown on the student dashboard."
            />
          </Field>

          <Field label="Instructions">
            <textarea
              rows={4}
              value={values.instructions}
              onChange={(event) => update("instructions", event.target.value)}
              className={cn(
                "w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30",
              )}
              placeholder="Submission rules, page format, and grading guidance."
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Due at">
              <Input
                type="datetime-local"
                value={values.due_at}
                onChange={(event) => update("due_at", event.target.value)}
              />
            </Field>
            <Field label="Status">
              <Select
                value={values.status}
                onValueChange={(value) =>
                  update("status", value as AssignmentFormValues["status"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Similarity threshold">
              <Input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={values.similarity_threshold}
                onChange={(event) =>
                  update(
                    "similarity_threshold",
                    Number(
                      event.target.value ||
                        DEFAULT_ASSIGNMENT_FORM.similarity_threshold,
                    ),
                  )
                }
              />
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!values.course_id}>
              {isEditing ? "Save changes" : "Create assignment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">
        {label}
        {required ? <span className="text-red-400"> *</span> : null}
      </Label>
      {children}
    </div>
  );
}
