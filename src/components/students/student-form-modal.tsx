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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_SEMESTERS,
} from "@/constants/students";
import type { Student, StudentFormValues } from "@/types/student";

interface StudentFormModalProps {
  open: boolean;
  student: Student | null;
  onClose: () => void;
  onSave: (values: StudentFormValues) => void;
}

const defaultValues: StudentFormValues = {
  rollNumber: "",
  name: "",
  email: "",
  department: STUDENT_DEPARTMENTS[0],
  semester: 1,
  section: "A",
  attendance: 85,
  bluetoothStatus: "disconnected",
  faceRegistered: false,
  deviceRegistered: false,
  status: "active",
};

export function StudentFormModal({
  open,
  student,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const [values, setValues] = useState<StudentFormValues>(defaultValues);
  const isEditing = Boolean(student);

  useEffect(() => {
    if (!open) return;

    if (student) {
      setValues({
        rollNumber: student.rollNumber,
        name: student.name,
        email: student.email,
        department: student.department,
        semester: student.semester,
        section: student.section,
        attendance: student.attendance,
        bluetoothStatus: student.bluetoothStatus,
        faceRegistered: student.faceRegistered,
        deviceRegistered: student.deviceRegistered,
        status: student.status,
      });
    } else {
      setValues(defaultValues);
    }
  }, [open, student]);

  const update = <K extends keyof StudentFormValues>(
    key: K,
    value: StudentFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave(values);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-zinc-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit student" : "Add new student"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update student details and enrollment information."
              : "Enter student details to add them to the roster."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Roll number" required>
              <Input
                value={values.rollNumber}
                onChange={(e) => update("rollNumber", e.target.value)}
                placeholder="CS2024001"
                required
              />
            </FormField>
            <FormField label="Full name" required>
              <Input
                value={values.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Jane Doe"
                required
              />
            </FormField>
          </div>

          <FormField label="Email" required>
            <Input
              type="email"
              value={values.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="jane.doe@university.edu"
              required
            />
          </FormField>

          <FormField label="Department" required>
            <Select
              value={values.department}
              onValueChange={(value) => update("department", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Semester">
              <Select
                value={String(values.semester)}
                onValueChange={(value) => update("semester", Number(value))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STUDENT_SEMESTERS.map((sem) => (
                    <SelectItem key={sem} value={String(sem)}>
                      {sem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Section">
              <Select
                value={values.section}
                onValueChange={(value) => update("section", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STUDENT_SECTIONS.map((section) => (
                    <SelectItem key={section} value={section}>
                      {section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Attendance %">
              <Input
                type="number"
                min={0}
                max={100}
                value={values.attendance}
                onChange={(e) =>
                  update("attendance", Number(e.target.value) || 0)
                }
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Bluetooth status">
              <Select
                value={values.bluetoothStatus}
                onValueChange={(value) =>
                  update(
                    "bluetoothStatus",
                    value as StudentFormValues["bluetoothStatus"],
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="connected">Connected</SelectItem>
                  <SelectItem value="disconnected">Disconnected</SelectItem>
                  <SelectItem value="pairing">Pairing</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Account status">
              <Select
                value={values.status}
                onValueChange={(value) =>
                  update("status", value as StudentFormValues["status"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={values.faceRegistered}
                onCheckedChange={(checked) =>
                  update("faceRegistered", checked === true)
                }
              />
              Face registered
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={values.deviceRegistered}
                onCheckedChange={(checked) =>
                  update("deviceRegistered", checked === true)
                }
              />
              Device registered
            </label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditing ? "Save changes" : "Add student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">
        {label}
        {required && <span className="text-red-400"> *</span>}
      </Label>
      {children}
    </div>
  );
}
