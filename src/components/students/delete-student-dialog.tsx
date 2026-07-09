"use client";

import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Student } from "@/types/student";

interface DeleteStudentDialogProps {
  target: Student | Student[] | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteStudentDialog({
  target,
  onConfirm,
  onCancel,
}: DeleteStudentDialogProps) {
  const open = Boolean(target);
  const count = target ? (Array.isArray(target) ? target.length : 1) : 0;
  const name = target && !Array.isArray(target) ? target.name : null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="border-white/10 bg-zinc-900 sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-red-500/15">
            <AlertTriangle className="size-5 text-red-400" />
          </div>
          <DialogTitle>
            {count > 1 ? `Delete ${count} students?` : "Delete student?"}
          </DialogTitle>
          <DialogDescription>
            {count > 1
              ? "This will permanently remove the selected students from the roster. This action cannot be undone."
              : `This will permanently remove ${name ?? "this student"} from the roster. This action cannot be undone.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
