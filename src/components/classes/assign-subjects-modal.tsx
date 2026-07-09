"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ClassItem, Subject } from "@/types/class";

interface AssignSubjectsModalProps {
  cls: ClassItem | null;
  subjects: Subject[];
  onClose: () => void;
  onSave: (classId: string, subjectIds: string[]) => void;
}

export function AssignSubjectsModal({
  cls,
  subjects,
  onClose,
  onSave,
}: AssignSubjectsModalProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (cls) setSelected(new Set(cls.subjectIds));
    else setSelected(new Set());
  }, [cls]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = () => {
    if (!cls) return;
    onSave(cls.id, Array.from(selected));
  };

  return (
    <Dialog open={Boolean(cls)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-white/10 bg-zinc-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign subjects</DialogTitle>
          <DialogDescription>
            Choose subjects taught in{" "}
            <span className="font-medium text-foreground">{cls?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[300px] rounded-lg border border-white/10">
          <div className="space-y-1 p-2">
            {subjects.map((subject) => (
              <label
                key={subject.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
              >
                <Checkbox
                  checked={selected.has(subject.id)}
                  onCheckedChange={() => toggle(subject.id)}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{subject.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {subject.code} · {subject.credits} credits
                  </p>
                </div>
              </label>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save subjects</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
