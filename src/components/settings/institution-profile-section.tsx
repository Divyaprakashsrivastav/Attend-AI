"use client";

import { Building2 } from "lucide-react";

import {
  SettingsCard,
  SettingsField,
  SettingsSection,
} from "@/components/settings/settings-primitives";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INSTITUTION_TYPES, TIMEZONES } from "@/constants/settings";
import type { InstitutionProfile } from "@/types/settings";

interface InstitutionProfileSectionProps {
  data: InstitutionProfile;
  onChange: (patch: Partial<InstitutionProfile>) => void;
}

export function InstitutionProfileSection({
  data,
  onChange,
}: InstitutionProfileSectionProps) {
  return (
    <SettingsSection
      title="Institution profile"
      description="Campus identity, contact details, and academic calendar settings."
    >
      <SettingsCard>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10">
            <Building2 className="size-6 text-violet-400" />
          </div>
          <div>
            <p className="font-medium">{data.name}</p>
            <p className="text-xs text-muted-foreground">{data.code}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField label="Institution name">
            <Input
              value={data.name}
              onChange={(e) => onChange({ name: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Institution code">
            <Input
              value={data.code}
              onChange={(e) => onChange({ code: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Type">
            <Select
              value={data.type}
              onValueChange={(value) => onChange({ type: value })}
            >
              <SelectTrigger className="w-full border-white/10 bg-white/[0.03]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INSTITUTION_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsField>
          <SettingsField label="Academic year">
            <Input
              value={data.academicYear}
              onChange={(e) => onChange({ academicYear: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Address" className="sm:col-span-2">
            <Input
              value={data.address}
              onChange={(e) => onChange({ address: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="City">
            <Input
              value={data.city}
              onChange={(e) => onChange({ city: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Country">
            <Input
              value={data.country}
              onChange={(e) => onChange({ country: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Timezone">
            <Select
              value={data.timezone}
              onValueChange={(value) => onChange({ timezone: value })}
            >
              <SelectTrigger className="w-full border-white/10 bg-white/[0.03]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsField>
          <SettingsField label="Contact email">
            <Input
              type="email"
              value={data.contactEmail}
              onChange={(e) => onChange({ contactEmail: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
          <SettingsField label="Contact phone">
            <Input
              value={data.contactPhone}
              onChange={(e) => onChange({ contactPhone: e.target.value })}
              className="border-white/10 bg-white/[0.03]"
            />
          </SettingsField>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
