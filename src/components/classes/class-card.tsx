"use client";

import { motion } from "framer-motion";
import {
  BookMarked,
  Calendar,
  DoorOpen,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

import { GlassCard } from "@/components/common/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getClassColorStyles, getClassInitials } from "@/lib/classes/colors";
import { formatTimeRange } from "@/lib/classes/utils";
import { cn } from "@/lib/utils";
import type { ClassItem, Classroom, Subject } from "@/types/class";
import { DAY_LABELS } from "@/types/class";

interface ClassCardProps {
  cls: ClassItem;
  classroom: Classroom | null;
  subjects: Subject[];
  index: number;
  onEdit: (cls: ClassItem) => void;
  onDelete: (cls: ClassItem) => void;
  onAssignStudents: (cls: ClassItem) => void;
  onAssignSubjects: (cls: ClassItem) => void;
  onAssignSchedule: (cls: ClassItem) => void;
  onAssignClassroom: (cls: ClassItem) => void;
}

export function ClassCard({
  cls,
  classroom,
  subjects,
  index,
  onEdit,
  onDelete,
  onAssignStudents,
  onAssignSubjects,
  onAssignSchedule,
  onAssignClassroom,
}: ClassCardProps) {
  const colors = getClassColorStyles(cls.color);
  const nextSlots = cls.schedule.slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
    >
      <GlassCard
        variant="dashboard"
        hover
        className="group relative flex h-full flex-col overflow-hidden"
      >
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b",
            colors.gradient,
          )}
        />

        <div className="relative flex flex-1 flex-col p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-12 items-center justify-center rounded-xl border text-sm font-bold",
                  colors.bg,
                  colors.border,
                  colors.text,
                )}
              >
                {getClassInitials(cls)}
              </div>
              <div className="min-w-0">
                <h3 className="line-clamp-1 font-semibold text-foreground">
                  {cls.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {cls.code} · Sem {cls.semester}-{cls.section}
                </p>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 opacity-60 group-hover:opacity-100"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(cls)}>
                  <Pencil className="size-4" />
                  Edit class
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssignStudents(cls)}>
                  <UserPlus className="size-4" />
                  Assign students
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssignSubjects(cls)}>
                  <BookMarked className="size-4" />
                  Assign subjects
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssignSchedule(cls)}>
                  <Calendar className="size-4" />
                  Assign schedule
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssignClassroom(cls)}>
                  <DoorOpen className="size-4" />
                  Assign classroom
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onDelete(cls)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <p className="mb-4 line-clamp-2 text-xs text-muted-foreground">
            {cls.description}
          </p>

          <div className="mb-4 flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className={cn(
                "capitalize",
                cls.status === "active"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-500/20 bg-zinc-500/10 text-zinc-400",
              )}
            >
              {cls.status}
            </Badge>
            <Badge variant="outline" className="border-white/10">
              {cls.department}
            </Badge>
          </div>

          <div className="mt-auto space-y-3 border-t border-white/10 pt-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <Stat
                icon={Users}
                label="Students"
                value={cls.studentIds.length}
              />
              <Stat
                icon={BookMarked}
                label="Subjects"
                value={cls.subjectIds.length}
              />
            </div>

            {classroom && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <DoorOpen className="size-3.5 shrink-0" />
                <span className="truncate">
                  {classroom.name}, {classroom.building}
                </span>
              </div>
            )}

            {nextSlots.length > 0 && (
              <div className="space-y-1.5">
                {nextSlots.map((slot) => {
                  const subject = subjects.find((s) => s.id === slot.subjectId);
                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 text-xs"
                    >
                      <span className={cn("font-medium", colors.text)}>
                        {DAY_LABELS[slot.day]}
                      </span>
                      <span className="truncate text-muted-foreground">
                        {subject?.code ?? "—"}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {formatTimeRange(slot.startTime, slot.endTime)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-3.5 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto font-semibold tabular-nums">{value}</span>
    </div>
  );
}
