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
import type { ClassItem } from "@/types/class";

interface DeleteClassDialogProps {
  target: ClassItem | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteClassDialog({
  target,
  onConfirm,
  onCancel,
}: DeleteClassDialogProps) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="border-white/10 bg-zinc-900 sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-red-500/15">
            <AlertTriangle className="size-5 text-red-400" />
          </div>
          <DialogTitle>Delete class?</DialogTitle>
          <DialogDescription>
            This will permanently remove{" "}
            <span className="font-medium text-foreground">
              {target?.name ?? "this class"}
            </span>{" "}
            and all assigned data. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Delete class
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
