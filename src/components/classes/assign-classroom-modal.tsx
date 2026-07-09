"use client";

import { useEffect, useState } from "react";
import { Building2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ClassItem, Classroom } from "@/types/class";

interface AssignClassroomModalProps {
  cls: ClassItem | null;
  classrooms: Classroom[];
  onClose: () => void;
  onSave: (classId: string, classroomId: string | null) => void;
}

export function AssignClassroomModal({
  cls,
  classrooms,
  onClose,
  onSave,
}: AssignClassroomModalProps) {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setSelected(cls?.classroomId ?? null);
  }, [cls]);

  const handleSave = () => {
    if (!cls) return;
    onSave(cls.id, selected);
  };

  return (
    <Dialog open={Boolean(cls)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-white/10 bg-zinc-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign classroom</DialogTitle>
          <DialogDescription>
            Choose a room for{" "}
            <span className="font-medium text-foreground">{cls?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className={cn(
              "w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors",
              selected === null
                ? "border-violet-500/40 bg-violet-500/10"
                : "border-white/10 hover:bg-white/[0.03]",
            )}
          >
            No classroom assigned
          </button>

          {classrooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelected(room.id)}
              className={cn(
                "w-full rounded-lg border px-4 py-3 text-left transition-colors",
                selected === room.id
                  ? "border-violet-500/40 bg-violet-500/10"
                  : "border-white/10 hover:bg-white/[0.03]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{room.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {room.building} · Floor {room.floor}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="size-3" />
                    {room.capacity}
                  </span>
                  <span className="flex items-center gap-1">
                    <Building2 className="size-3" />
                    {room.id}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save classroom</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
