"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GlassCard } from "@/components/common/glass-card";
import {
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_SEMESTERS,
} from "@/constants/students";
import { studentApi } from "@/lib/api/student";

export function StudentSettingsPanel() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ["student", "profile"],
    queryFn: studentApi.getProfile,
  });

  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState<string>(STUDENT_DEPARTMENTS[0]);
  const [semester, setSemester] = useState(String(STUDENT_SEMESTERS[0]));
  const [section, setSection] = useState<string>(STUDENT_SECTIONS[0]);
  const [batch, setBatch] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  useEffect(() => {
    const profile = profileQuery.data;
    if (!profile) return;
    setPhone(profile.phone ?? "");
    setDepartment(profile.department ?? STUDENT_DEPARTMENTS[0]);
    setSemester(String(profile.semester ?? STUDENT_SEMESTERS[0]));
    setSection(profile.section ?? STUDENT_SECTIONS[0]);
    setBatch(profile.batch ?? "");
    setEmergencyName(profile.emergency_contact_name ?? "");
    setEmergencyPhone(profile.emergency_contact_phone ?? "");
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      studentApi.updateProfile({
        phone: phone.trim() || null,
        department,
        semester: Number(semester),
        section,
        batch: batch.trim() || null,
        emergency_contact_name: emergencyName.trim() || null,
        emergency_contact_phone: emergencyPhone.trim() || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
      toast.success("Profile updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  if (profileQuery.isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white/5" />;
  }

  if (!profileQuery.data) {
    return (
      <GlassCard variant="dashboard" className="p-6">
        <p className="text-sm text-muted-foreground">
          Unable to load your profile. Try signing in again.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="dashboard" className="p-6">
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          saveMutation.mutate();
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+1 555 0100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="batch">Batch</Label>
            <Input
              id="batch"
              value={batch}
              onChange={(event) => setBatch(event.target.value)}
              placeholder="e.g. 2024–2028"
            />
          </div>
          <div className="space-y-2">
            <Label>Department</Label>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_DEPARTMENTS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Semester</Label>
            <Select value={semester} onValueChange={setSemester}>
              <SelectTrigger>
                <SelectValue placeholder="Semester" />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_SEMESTERS.map((item) => (
                  <SelectItem key={item} value={String(item)}>
                    Semester {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Section</Label>
            <Select value={section} onValueChange={setSection}>
              <SelectTrigger>
                <SelectValue placeholder="Section" />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_SECTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    Section {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="emergencyName">Emergency contact</Label>
            <Input
              id="emergencyName"
              value={emergencyName}
              onChange={(event) => setEmergencyName(event.target.value)}
              placeholder="Parent or guardian"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="emergencyPhone">Emergency phone</Label>
            <Input
              id="emergencyPhone"
              value={emergencyPhone}
              onChange={(event) => setEmergencyPhone(event.target.value)}
              placeholder="+1 555 0199"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={saveMutation.isPending}
          className="bg-white text-black hover:bg-white/90"
        >
          {saveMutation.isPending ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </GlassCard>
  );
}
