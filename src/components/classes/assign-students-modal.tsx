"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";

import { StudentAvatar } from "@/components/students/student-avatar";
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
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ClassItem } from "@/types/class";
import type { Student } from "@/types/student";

interface AssignStudentsModalProps {
  cls: ClassItem | null;
  students: Student[];
  onClose: () => void;
  onSave: (classId: string, studentIds: string[]) => void;
}

export function AssignStudentsModal({
  cls,
  students,
  onClose,
  onSave,
}: AssignStudentsModalProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (cls) setSelected(new Set(cls.studentIds));
    else setSelected(new Set());
    setSearch("");
  }, [cls]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    );
  }, [students, search]);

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
      <DialogContent className="flex max-h-[85vh] flex-col border-white/10 bg-zinc-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign students</DialogTitle>
          <DialogDescription>
            Select students for{" "}
            <span className="font-medium text-foreground">{cls?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students..."
            className="pl-9"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          {selected.size} of {students.length} selected
        </p>

        <ScrollArea className="h-[320px] rounded-lg border border-white/10">
          <div className="space-y-1 p-2">
            {filtered.map((student) => (
              <label
                key={student.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.03]"
              >
                <Checkbox
                  checked={selected.has(student.id)}
                  onCheckedChange={() => toggle(student.id)}
                />
                <StudentAvatar student={student} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{student.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {student.rollNumber} · {student.email}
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
          <Button onClick={handleSave}>Save assignment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
