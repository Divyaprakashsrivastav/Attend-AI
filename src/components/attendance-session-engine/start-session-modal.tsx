"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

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
import type {
  CourseOption,
  StartSessionPayload,
  VerificationMethod,
} from "@/types/attendance-session-live";

const VERIFICATION_OPTIONS: { value: VerificationMethod; label: string }[] = [
  { value: "MANUAL", label: "Manual join (Bluetooth coming soon)" },
];

interface StartSessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: CourseOption[];
  isLoading?: boolean;
  onSubmit: (payload: StartSessionPayload) => Promise<unknown>;
}

export function StartSessionModal({
  open,
  onOpenChange,
  courses,
  isLoading,
  onSubmit,
}: StartSessionModalProps) {
  const [courseId, setCourseId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [duration, setDuration] = useState("10");
  const [method, setMethod] = useState<VerificationMethod>("MANUAL");
  const [submitting, setSubmitting] = useState(false);

  const selectedCourse = courses.find((c) => c.id === courseId);

  useEffect(() => {
    if (!open) return;
    if (courses.length > 0 && !courseId) {
      setCourseId(courses[0]!.id);
      setSubjectId(courses[0]!.subject_id);
    }
  }, [open, courses, courseId]);

  useEffect(() => {
    if (selectedCourse) {
      setSubjectId(selectedCourse.subject_id);
    }
  }, [selectedCourse]);

  const handleSubmit = async () => {
    if (!courseId || !subjectId) return;
    setSubmitting(true);
    try {
      await onSubmit({
        course_id: courseId,
        subject_id: subjectId,
        duration_minutes: Number(duration),
        verification_method: method,
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-white/10 bg-zinc-950/95 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start attendance session</DialogTitle>
          <DialogDescription>
            Select your class and verification method. A unique session code and
            QR link will be generated automatically.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-8 animate-spin text-violet-400" />
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Class</Label>
              <Select value={courseId} onValueChange={setCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.code} — {course.name} (Sec {course.section})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Subject</Label>
              <Input
                readOnly
                value={
                  selectedCourse
                    ? `${selectedCourse.subject_name}`
                    : "Select a class first"
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Attendance duration (minutes)</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["10", "15", "30", "45", "60", "90", "120"].map((m) => (
                    <SelectItem key={m} value={m}>
                      {m} minutes
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Verification method</Label>
              <Select
                value={method}
                onValueChange={(v) => setMethod(v as VerificationMethod)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VERIFICATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={submitting || !courseId || courses.length === 0}
            className="bg-gradient-to-r from-violet-500 to-cyan-500 text-white"
          >
            {submitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : null}
            Start session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
