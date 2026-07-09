"use client";

import {
  SettingsCard,
  SettingsField,
  SettingsSection,
} from "@/components/settings/settings-primitives";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { STUDENT_DEPARTMENTS } from "@/constants/students";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TeacherProfile } from "@/types/settings";

interface TeacherProfileSectionProps {
  data: TeacherProfile;
  onChange: (patch: Partial<TeacherProfile>) => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TeacherProfileSection({
  data,
  onChange,
}: TeacherProfileSectionProps) {
  return (
    <SettingsSection
      title="Teacher profile"
      description="Your personal information visible to students and administrators."
    >
      <SettingsCard>
        <div className="mb-5 flex items-center gap-4">
          <Avatar className="size-16 ring-2 ring-violet-500/30">
            <AvatarImage src="" alt={data.name} />
            <AvatarFallback className="bg-violet-500/20 text-lg text-violet-300">
              {getInitials(data.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{data.name}</p>
            <p className="text-sm text-muted-foreground">{data.title}</p>
            <p className="text-xs text-muted-foreground">{data.employeeId}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField label="Full name">
            <Input
              value={data.name}
              onChange={(e) => onChange({ name: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Email">
            <Input
              type="email"
              value={data.email}
              onChange={(e) => onChange({ email: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Employee ID">
            <Input
              value={data.employeeId}
              onChange={(e) => onChange({ employeeId: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Job title">
            <Input
              value={data.title}
              onChange={(e) => onChange({ title: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Department">
            <Select
              value={data.department}
              onValueChange={(value) => onChange({ department: value })}
            >
              <SelectTrigger className="w-full border-white/10 bg-white/[0.03]">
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
          </SettingsField>
          <SettingsField label="Phone">
            <Input
              value={data.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Office" className="sm:col-span-2">
            <Input
              value={data.office}
              onChange={(e) => onChange({ office: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Bio" className="sm:col-span-2">
            <textarea
              value={data.bio}
              onChange={(e) => onChange({ bio: e.target.value })}
              rows={3}
              className="flex w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
            />
          </SettingsField>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
