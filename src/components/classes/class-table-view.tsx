"use client";

import {
  BookMarked,
  Calendar,
  DoorOpen,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserPlus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getClassColorStyles } from "@/lib/classes/colors";
import { cn } from "@/lib/utils";
import type { ClassItem, Classroom } from "@/types/class";

interface ClassTableViewProps {
  classes: ClassItem[];
  getClassroom: (id: string | null) => Classroom | null;
  onEdit: (cls: ClassItem) => void;
  onDelete: (cls: ClassItem) => void;
  onAssignStudents: (cls: ClassItem) => void;
  onAssignSubjects: (cls: ClassItem) => void;
  onAssignSchedule: (cls: ClassItem) => void;
  onAssignClassroom: (cls: ClassItem) => void;
}

export function ClassTableView({
  classes,
  getClassroom,
  onEdit,
  onDelete,
  onAssignStudents,
  onAssignSubjects,
  onAssignSchedule,
  onAssignClassroom,
}: ClassTableViewProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-transparent">
            <TableHead className="text-muted-foreground">Class</TableHead>
            <TableHead className="hidden text-muted-foreground md:table-cell">
              Department
            </TableHead>
            <TableHead className="hidden text-muted-foreground sm:table-cell">
              Sem / Sec
            </TableHead>
            <TableHead className="text-muted-foreground">Students</TableHead>
            <TableHead className="hidden text-muted-foreground lg:table-cell">
              Subjects
            </TableHead>
            <TableHead className="hidden text-muted-foreground xl:table-cell">
              Classroom
            </TableHead>
            <TableHead className="hidden text-muted-foreground lg:table-cell">
              Sessions
            </TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {classes.map((cls) => {
            const colors = getClassColorStyles(cls.color);
            const classroom = getClassroom(cls.classroomId);

            return (
              <TableRow
                key={cls.id}
                className="border-white/10 hover:bg-white/[0.03]"
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold",
                        colors.bg,
                        colors.border,
                        colors.text,
                      )}
                    >
                      {cls.code.slice(0, 3)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{cls.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {cls.code}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm md:table-cell">
                  {cls.department}
                </TableCell>
                <TableCell className="hidden text-sm sm:table-cell">
                  {cls.semester} / {cls.section}
                </TableCell>
                <TableCell className="tabular-nums">
                  {cls.studentIds.length}
                </TableCell>
                <TableCell className="hidden tabular-nums lg:table-cell">
                  {cls.subjectIds.length}
                </TableCell>
                <TableCell className="hidden text-sm xl:table-cell">
                  {classroom ? classroom.name : "—"}
                </TableCell>
                <TableCell className="hidden tabular-nums lg:table-cell">
                  {cls.schedule.length}
                </TableCell>
                <TableCell>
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
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(cls)}>
                        <Pencil className="size-4" />
                        Edit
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
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
