import type { Metadata } from "next";

import { BluetoothMonitoringPage } from "@/components/bluetooth-monitoring";
import { constructMetadata } from "@/lib/metadata";

export const metadata: Metadata = constructMetadata({
  title: "Bluetooth Monitoring",
  description:
    "Monitor BLE broadcast status, nearby devices, and student connection health in real time.",
  noIndex: true,
});

export default function BluetoothSessionsPage() {
  return <BluetoothMonitoringPage />;
}
