"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { FileImage, FileText, UploadCloud, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { StudentAssignment } from "@/types/assignments";

interface StudentAssignmentUploadModalProps {
  open: boolean;
  assignment: StudentAssignment | null;
  isSubmitting: boolean;
  progress: number;
  onClose: () => void;
  onSubmit: (files: File[], notes: string) => void;
}

export function StudentAssignmentUploadModal({
  open,
  assignment,
  isSubmitting,
  progress,
  onClose,
  onSubmit,
}: StudentAssignmentUploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!open) {
      setFiles([]);
      setNotes("");
      setIsDragging(false);
    }
  }, [open]);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => {
        if (preview.url) URL.revokeObjectURL(preview.url);
      });
    };
  }, [previews]);

  const addFiles = (incoming: FileList | File[]) => {
    const next = Array.from(incoming);
    setFiles((prev) => {
      const seen = new Set(prev.map((file) => `${file.name}-${file.size}`));
      return [
        ...prev,
        ...next.filter((file) => !seen.has(`${file.name}-${file.size}`)),
      ];
    });
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, current) => current !== index));
  };

  const canSubmit = Boolean(assignment && files.length > 0 && !isSubmitting);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-zinc-900 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {assignment ? `Submit ${assignment.title}` : "Submit assignment"}
          </DialogTitle>
          <DialogDescription>
            Upload a PDF or image set of your handwritten work. The backend will
            run OCR, page checks, and similarity analysis after upload.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "rounded-2xl border border-dashed px-6 py-10 text-center transition-colors",
              isDragging
                ? "border-violet-400 bg-violet-500/10"
                : "border-white/10 bg-white/5",
            )}
          >
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-violet-500/10">
              <UploadCloud className="size-6 text-violet-300" />
            </div>
            <p className="text-sm font-medium text-white">
              Drag and drop your files here
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Accepted: PDF, JPG, PNG, JPEG, WEBP
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => inputRef.current?.click()}
            >
              Choose files
            </Button>
            <input
              ref={inputRef}
              type="file"
              hidden
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(event) => {
                if (event.target.files) addFiles(event.target.files);
              }}
            />
          </div>

          {files.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {previews.map((preview, index) => (
                <div
                  key={`${preview.file.name}-${preview.file.size}-${index}`}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                        {preview.file.type === "application/pdf" ? (
                          <FileText className="size-5" />
                        ) : (
                          <FileImage className="size-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {preview.file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {(preview.file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="rounded-full p-1 text-muted-foreground transition hover:bg-white/10 hover:text-white"
                      aria-label={`Remove ${preview.file.name}`}
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {preview.url ? (
                    <img
                      src={preview.url}
                      alt={preview.file.name}
                      className="h-40 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/20 text-xs text-muted-foreground">
                      PDF preview will be processed after upload
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Notes for your instructor
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
              placeholder="Optional notes about page order, corrections, or resubmission changes."
            />
          </div>

          {isSubmitting ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Uploading and processing</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSubmit(files, notes)}
          >
            {assignment?.submission
              ? "Resubmit assignment"
              : "Submit assignment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
