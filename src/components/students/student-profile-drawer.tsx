"use client";

import {
  Bluetooth,
  Mail,
  Pencil,
  ScanFace,
  Smartphone,
  Trash2,
} from "lucide-react";

import { StudentAvatar } from "@/components/students/student-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Student } from "@/types/student";

interface StudentProfileDrawerProps {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

const statusStyles = {
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  inactive: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  suspended: "bg-red-500/15 text-red-400 border-red-500/20",
} as const;

export function StudentProfileDrawer({
  student,
  onClose,
  onEdit,
  onDelete,
}: StudentProfileDrawerProps) {
  return (
    <Sheet open={Boolean(student)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto border-white/10 bg-zinc-900 sm:max-w-md">
        {student && (
          <>
            <SheetHeader className="space-y-4 pb-2">
              <div className="flex items-start gap-4 pr-8">
                <StudentAvatar
                  student={student}
                  size="lg"
                  showStatus
                  status={student.status}
                />
                <div className="min-w-0 space-y-1">
                  <SheetTitle className="text-left text-xl">
                    {student.name}
                  </SheetTitle>
                  <SheetDescription className="text-left">
                    {student.rollNumber}
                  </SheetDescription>
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-1 capitalize",
                      statusStyles[student.status],
                    )}
                  >
                    {student.status}
                  </Badge>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-6 px-4 pb-4">
              <section className="space-y-3">
                <h4 className="dashboard-label text-xs">Contact</h4>
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="size-4 text-muted-foreground" />
                  <span className="truncate">{student.email}</span>
                </div>
              </section>

              <Separator className="bg-white/10" />

              <section className="space-y-3">
                <h4 className="dashboard-label text-xs">Enrollment</h4>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <Detail label="Department" value={student.department} />
                  <Detail label="Semester" value={String(student.semester)} />
                  <Detail label="Section" value={student.section} />
                  <Detail label="Roll number" value={student.rollNumber} />
                </dl>
              </section>

              <Separator className="bg-white/10" />

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="dashboard-label text-xs">Attendance</h4>
                  <span className="text-sm font-semibold tabular-nums">
                    {student.attendance}%
                  </span>
                </div>
                <Progress value={student.attendance} className="h-2" />
              </section>

              <Separator className="bg-white/10" />

              <section className="space-y-3">
                <h4 className="dashboard-label text-xs">Device & biometrics</h4>
                <div className="space-y-2">
                  <DeviceRow
                    icon={Bluetooth}
                    label="Bluetooth"
                    value={student.bluetoothStatus}
                    active={student.bluetoothStatus === "connected"}
                  />
                  <DeviceRow
                    icon={ScanFace}
                    label="Face registration"
                    value={
                      student.faceRegistered ? "Registered" : "Not registered"
                    }
                    active={student.faceRegistered}
                  />
                  <DeviceRow
                    icon={Smartphone}
                    label="Device registration"
                    value={
                      student.deviceRegistered ? "Registered" : "Not registered"
                    }
                    active={student.deviceRegistered}
                  />
                </div>
              </section>

              <div className="flex gap-2 pt-2">
                <Button
                  className="flex-1"
                  variant="outline"
                  onClick={() => onEdit(student)}
                >
                  <Pencil className="size-4" />
                  Edit
                </Button>
                <Button variant="destructive" onClick={() => onDelete(student)}>
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

function DeviceRow({
  icon: Icon,
  label,
  value,
  active,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  active: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-2">
        <Icon
          className={cn(
            "size-4",
            active ? "text-emerald-400" : "text-muted-foreground",
          )}
        />
        <span className="text-sm">{label}</span>
      </div>
      <span
        className={cn(
          "text-xs capitalize",
          active ? "text-emerald-400" : "text-muted-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
}
