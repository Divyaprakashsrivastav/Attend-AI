import type { Metadata } from "next";

import { SettingsPage } from "@/components/settings";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Settings",
  description:
    "Manage institution profile, Bluetooth, AI verification, notifications, theme, and security.",
  noIndex: true,
});

export default function DashboardSettingsPage() {
  return <SettingsPage />;
}
