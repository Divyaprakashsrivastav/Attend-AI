"use client";

import { ClassCard } from "@/components/classes/class-card";
import type { ClassItem, Classroom, Subject } from "@/types/class";

interface ClassCardsViewProps {
  classes: ClassItem[];
  getClassroom: (id: string | null) => Classroom | null;
  subjects: Subject[];
  onEdit: (cls: ClassItem) => void;
  onDelete: (cls: ClassItem) => void;
  onAssignStudents: (cls: ClassItem) => void;
  onAssignSubjects: (cls: ClassItem) => void;
  onAssignSchedule: (cls: ClassItem) => void;
  onAssignClassroom: (cls: ClassItem) => void;
}

export function ClassCardsView({
  classes,
  getClassroom,
  subjects,
  onEdit,
  onDelete,
  onAssignStudents,
  onAssignSubjects,
  onAssignSchedule,
  onAssignClassroom,
}: ClassCardsViewProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {classes.map((cls, index) => (
        <ClassCard
          key={cls.id}
          cls={cls}
          classroom={getClassroom(cls.classroomId)}
          subjects={subjects}
          index={index}
          onEdit={onEdit}
          onDelete={onDelete}
          onAssignStudents={onAssignStudents}
          onAssignSubjects={onAssignSubjects}
          onAssignSchedule={onAssignSchedule}
          onAssignClassroom={onAssignClassroom}
        />
      ))}
    </div>
  );
}
