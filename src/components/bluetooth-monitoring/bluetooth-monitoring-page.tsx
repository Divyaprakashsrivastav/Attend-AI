"use client";

import { Bluetooth, Radio } from "lucide-react";

import {
  BluetoothStatCards,
  TeacherDeviceCard,
} from "@/components/bluetooth-monitoring/bluetooth-stat-cards";
import { BroadcastStatusPanel } from "@/components/bluetooth-monitoring/broadcast-status-panel";
import { DeviceEventsFeed } from "@/components/bluetooth-monitoring/device-events-feed";
import { NearbyDevicesPanel } from "@/components/bluetooth-monitoring/nearby-devices-panel";
import { SignalStrengthChart } from "@/components/bluetooth-monitoring/signal-strength-chart";
import { StudentDevicesTable } from "@/components/bluetooth-monitoring/student-devices-table";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { useBluetoothMonitoring } from "@/hooks/use-bluetooth-monitoring";

export function BluetoothMonitoringPage() {
  const ble = useBluetoothMonitoring();

  if (!ble.hasActiveAttendance || !ble.activeSession) {
    return (
      <div className="relative z-10 space-y-6 p-4 md:p-6">
        <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/60 p-12 text-center backdrop-blur-xl">
          <Bluetooth className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h3 className="text-lg font-semibold">
            No active attendance session
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Start a live attendance session first, then return here to enable
            Bluetooth eligibility for enrolled students.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Bluetooth className="size-5 text-cyan-400" />
            <h1 className="dashboard-heading text-2xl md:text-3xl">
              Bluetooth Eligibility
            </h1>
            {ble.isMonitoring && (
              <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative size-1.5 rounded-full bg-emerald-500" />
                </span>
                Live
              </span>
            )}
          </div>
          <p className="dashboard-subheading">
            {ble.activeSession.class_name} · {ble.activeSession.subject_name} ·{" "}
            Session {ble.activeSession.session_code}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Radio className="size-3.5 text-violet-400" />
          <span>
            {ble.isMonitoring ? "Bluetooth eligibility live" : "Bluetooth idle"}{" "}
            · monitoring {ble.studentDevices.length} students
          </span>
        </div>
      </div>

      <BluetoothStatCards
        connectedCount={ble.connectedCount}
        nearbyCount={ble.nearbyCount}
        avgSignal={ble.avgSignal}
        isMonitoring={ble.isMonitoring}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <TeacherDeviceCard
            name={ble.teacherDevice.name}
            sessionCode={ble.teacherDevice.sessionCode}
            sessionUuid={ble.teacherDevice.sessionUuid}
            serviceUuid={ble.teacherDevice.serviceUuid}
            rssiThreshold={ble.teacherDevice.rssiThreshold}
            txPower={ble.teacherDevice.txPower}
            rangeMeters={ble.teacherDevice.rangeMeters}
            isMonitoring={ble.isMonitoring}
          />
          <BroadcastStatusPanel
            broadcast={ble.broadcast}
            isMonitoring={ble.isMonitoring}
            onToggle={ble.toggleMonitoring}
          />
        </div>

        <DashboardCard
          title="Device events"
          description="Latest detection and eligibility changes"
        >
          <DeviceEventsFeed events={ble.events} />
        </DashboardCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardCard
          title="Signal strength"
          description="Live RSSI trend for reported student detections"
          className="xl:col-span-2"
        >
          <SignalStrengthChart data={ble.signalHistory} />
        </DashboardCard>

        <DashboardCard
          title="Nearby devices"
          description="Latest beacon sightings from student browsers"
        >
          <NearbyDevicesPanel
            devices={ble.nearbyDevices}
            isMonitoring={ble.isMonitoring}
          />
        </DashboardCard>
      </div>

      <DashboardCard
        title="Student devices"
        description="Eligibility state by student and latest signal"
      >
        <StudentDevicesTable devices={ble.studentDevices} />
      </DashboardCard>
    </div>
  );
}
