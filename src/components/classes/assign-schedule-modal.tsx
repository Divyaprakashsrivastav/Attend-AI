"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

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
import { ScrollArea } from "@/components/ui/scroll-area";
import type {
  ClassItem,
  DayOfWeek,
  ScheduleSlot,
  Subject,
} from "@/types/class";
import { DAYS_OF_WEEK, DAY_LABELS } from "@/types/class";

interface AssignScheduleModalProps {
  cls: ClassItem | null;
  subjects: Subject[];
  onClose: () => void;
  onSave: (classId: string, schedule: ScheduleSlot[]) => void;
}

const emptySlot = (subjectId: string): ScheduleSlot => ({
  id: `SLOT-${uuidv4().slice(0, 8)}`,
  day: "monday",
  startTime: "09:00",
  endTime: "10:30",
  subjectId,
});

export function AssignScheduleModal({
  cls,
  subjects,
  onClose,
  onSave,
}: AssignScheduleModalProps) {
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);

  useEffect(() => {
    if (cls) setSlots(cls.schedule.map((s) => ({ ...s })));
    else setSlots([]);
  }, [cls]);

  const updateSlot = (id: string, patch: Partial<ScheduleSlot>) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addSlot = () => {
    const defaultSubject = subjects[0]?.id ?? "";
    setSlots((prev) => [...prev, emptySlot(defaultSubject)]);
  };

  const removeSlot = (id: string) => {
    setSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSave = () => {
    if (!cls) return;
    onSave(cls.id, slots);
  };

  const classSubjects = subjects.filter((s) => cls?.subjectIds.includes(s.id));
  const availableSubjects = classSubjects.length > 0 ? classSubjects : subjects;

  return (
    <Dialog open={Boolean(cls)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col border-white/10 bg-zinc-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign schedule</DialogTitle>
          <DialogDescription>
            Set weekly time slots for{" "}
            <span className="font-medium text-foreground">{cls?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[360px] pr-3">
          <div className="space-y-3">
            {slots.length === 0 && (
              <p className="rounded-lg border border-dashed border-white/10 py-8 text-center text-sm text-muted-foreground">
                No sessions scheduled. Add a time slot below.
              </p>
            )}
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="space-y-3 rounded-lg border border-white/10 bg-white/[0.02] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Session
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-red-400"
                    onClick={() => removeSlot(slot.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Day</Label>
                    <Select
                      value={slot.day}
                      onValueChange={(v) =>
                        updateSlot(slot.id, { day: v as DayOfWeek })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.map((day) => (
                          <SelectItem key={day} value={day}>
                            {DAY_LABELS[day]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Subject</Label>
                    <Select
                      value={slot.subjectId}
                      onValueChange={(v) =>
                        updateSlot(slot.id, { subjectId: v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSubjects.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.code} — {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Start</Label>
                    <Input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) =>
                        updateSlot(slot.id, { startTime: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">End</Label>
                    <Input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) =>
                        updateSlot(slot.id, { endTime: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSlot}
          className="gap-1.5"
        >
          <Plus className="size-4" />
          Add time slot
        </Button>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
