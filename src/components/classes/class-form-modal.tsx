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
import {
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_SEMESTERS,
} from "@/constants/students";
import { getClassColorStyles } from "@/lib/classes/colors";
import { cn } from "@/lib/utils";
import type { ClassFormValues, ClassItem } from "@/types/class";
import { CLASS_COLORS, DEFAULT_CLASS_FORM } from "@/types/class";

interface ClassFormModalProps {
  open: boolean;
  cls: ClassItem | null;
  onClose: () => void;
  onSave: (values: ClassFormValues) => void;
}

export function ClassFormModal({
  open,
  cls,
  onClose,
  onSave,
}: ClassFormModalProps) {
  const [values, setValues] = useState<ClassFormValues>(DEFAULT_CLASS_FORM);
  const isEditing = Boolean(cls);

  useEffect(() => {
    if (!open) return;
    if (cls) {
      setValues({
        name: cls.name,
        code: cls.code,
        description: cls.description,
        department: cls.department,
        semester: cls.semester,
        section: cls.section,
        academicYear: cls.academicYear,
        status: cls.status,
        color: cls.color,
      });
    } else {
      setValues(DEFAULT_CLASS_FORM);
    }
  }, [open, cls]);

  const update = <K extends keyof ClassFormValues>(
    key: K,
    value: ClassFormValues[K],
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(values);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-zinc-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit class" : "Create class"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update class details and enrollment settings."
              : "Set up a new class. You can assign students, subjects, and schedule after creation."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Class name" required>
              <Input
                value={values.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Data Structures"
                required
              />
            </Field>
            <Field label="Class code" required>
              <Input
                value={values.code}
                onChange={(e) => update("code", e.target.value)}
                placeholder="CS201-A"
                required
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              value={values.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Brief course description..."
              rows={3}
              className={cn(
                "w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30",
              )}
            />
          </Field>

          <Field label="Department" required>
            <Select
              value={values.department}
              onValueChange={(v) => update("department", v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Semester">
              <Select
                value={String(values.semester)}
                onValueChange={(v) => update("semester", Number(v))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STUDENT_SEMESTERS.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Section">
              <Select
                value={values.section}
                onValueChange={(v) => update("section", v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STUDENT_SECTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Academic year">
              <Input
                value={values.academicYear}
                onChange={(e) => update("academicYear", e.target.value)}
                placeholder="2024-25"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status">
              <Select
                value={values.status}
                onValueChange={(v) =>
                  update("status", v as ClassFormValues["status"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Color">
              <div className="flex flex-wrap gap-2">
                {CLASS_COLORS.map((color) => {
                  const styles = getClassColorStyles(color);
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update("color", color)}
                      className={cn(
                        "size-8 rounded-full border-2 transition-transform hover:scale-110",
                        styles.dot,
                        values.color === color
                          ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-900"
                          : "border-transparent opacity-60",
                      )}
                      aria-label={color}
                    />
                  );
                })}
              </div>
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditing ? "Save changes" : "Create class"}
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
        {required && <span className="text-red-400"> *</span>}
      </Label>
      {children}
    </div>
  );
}
