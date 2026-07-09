"use client";

import { Copy, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

interface TeacherBleAdvertiserPanelProps {
  beaconName: string;
  serviceUuid: string;
  sessionUuid: string;
}

export function TeacherBleAdvertiserPanel({
  beaconName,
  serviceUuid,
  sessionUuid,
}: TeacherBleAdvertiserPanelProps) {
  const copyValue = (value: string, label: string) => {
    void navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  };

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-5">
      <div className="mb-4 flex items-center gap-2 text-cyan-300">
        <Smartphone className="size-4" />
        <p className="text-sm font-semibold">Android BLE advertiser setup</p>
      </div>

      <ol className="space-y-2 text-sm leading-6 text-zinc-300">
        <li>1. Open the BLE Advertiser app on your Android phone.</li>
        <li>2. Start broadcasting the configured BLE service.</li>
      </ol>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <IdentityField
          label="Beacon name"
          value={beaconName}
          onCopy={() => copyValue(beaconName, "Beacon name")}
        />
        <IdentityField
          label="BLE service UUID"
          value={serviceUuid}
          mono
          onCopy={() => copyValue(serviceUuid, "BLE service UUID")}
        />
        <IdentityField
          label="Session UUID"
          value={sessionUuid || "Pending"}
          mono
          onCopy={() => {
            if (sessionUuid) copyValue(sessionUuid, "Session UUID");
          }}
        />
      </div>
    </div>
  );
}

function IdentityField({
  label,
  value,
  mono = false,
  onCopy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] text-muted-foreground uppercase">{label}</p>
          <p
            className={`truncate text-xs font-medium ${mono ? "font-mono" : ""}`}
          >
            {value}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          onClick={onCopy}
          disabled={value === "Pending"}
        >
          <Copy className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
