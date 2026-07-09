"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { attendanceApi } from "@/lib/api/attendance";
import { bluetoothAttendanceApi } from "@/lib/api/bluetooth-attendance";
import { rssiToPercent } from "@/lib/bluetooth-monitoring/utils";
import { resolveServiceUuid } from "@/lib/bluetooth/web-bluetooth-scan";
import type {
  BroadcastInfo,
  DeviceEvent,
  NearbyDevice,
  SignalDataPoint,
  StudentDevice,
  TeacherDevice,
} from "@/types/bluetooth-monitoring";

export function useBluetoothMonitoring() {
  const queryClient = useQueryClient();

  const activeQuery = useQuery({
    queryKey: ["attendance", "active", "bluetooth"],
    queryFn: attendanceApi.getActive,
    refetchInterval: 3_000,
  });

  const activeSession = activeQuery.data?.session ?? null;

  const bluetoothQuery = useQuery({
    queryKey: ["attendance", "bluetooth", activeSession?.id ?? null],
    queryFn: () => bluetoothAttendanceApi.getTeacherStatus(activeSession!.id),
    enabled: Boolean(activeSession?.id),
    refetchInterval: activeSession?.id ? 3_000 : false,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: ["attendance", "bluetooth"],
    });
    void queryClient.invalidateQueries({ queryKey: ["attendance", "active"] });
  };

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!activeSession) {
        throw new Error(
          "Start an attendance session before enabling Bluetooth",
        );
      }
      return bluetoothAttendanceApi.start({ session_id: activeSession.id });
    },
    onSuccess: () => {
      refresh();
      toast.success("Bluetooth eligibility started");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const stopMutation = useMutation({
    mutationFn: async () => {
      if (!activeSession) {
        throw new Error("No active attendance session found");
      }
      return bluetoothAttendanceApi.stop(activeSession.id);
    },
    onSuccess: () => {
      refresh();
      toast.success("Bluetooth eligibility stopped");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const teacherDevice: TeacherDevice = useMemo(
    () => ({
      name:
        bluetoothQuery.data?.beacon_name ??
        (activeSession?.session_code
          ? `AttendAI ${activeSession.session_code}`
          : "AttendAI Beacon"),
      sessionCode:
        bluetoothQuery.data?.attendance_session_code ??
        activeSession?.session_code ??
        "—",
      sessionUuid: bluetoothQuery.data?.session_uuid ?? "",
      serviceUuid: resolveServiceUuid(bluetoothQuery.data?.service_uuid),
      rssiThreshold: bluetoothQuery.data?.rssi_threshold ?? -70,
      txPower: bluetoothQuery.data?.tx_power ?? -59,
      rangeMeters: bluetoothQuery.data?.range_meters ?? 10,
    }),
    [activeSession?.session_code, bluetoothQuery.data],
  );

  const broadcast: BroadcastInfo = useMemo(
    () => ({
      status: bluetoothQuery.data?.status ?? "IDLE",
      beaconName: bluetoothQuery.data?.beacon_name ?? teacherDevice.name,
      serviceUuid: resolveServiceUuid(bluetoothQuery.data?.service_uuid),
      sessionUuid: bluetoothQuery.data?.session_uuid ?? "",
      txPower: bluetoothQuery.data?.tx_power ?? teacherDevice.txPower,
      rangeMeters:
        bluetoothQuery.data?.range_meters ?? teacherDevice.rangeMeters,
      rssiThreshold:
        bluetoothQuery.data?.rssi_threshold ?? teacherDevice.rssiThreshold,
      startedAt: bluetoothQuery.data?.broadcast_started_at ?? null,
    }),
    [bluetoothQuery.data, teacherDevice],
  );

  const studentDevices: StudentDevice[] = useMemo(
    () =>
      (bluetoothQuery.data?.student_devices ?? []).map((device) => ({
        id: device.id,
        studentId: device.student_id,
        name: device.name,
        rollNumber: device.roll_number,
        photoUrl: device.photo_url ?? "",
        deviceName: device.device_name,
        status: device.status,
        signalStrength: rssiToPercent(device.signal_strength),
        eligibilityStatus: device.eligibility_status,
        lastSeenAt: device.last_seen_at,
      })),
    [bluetoothQuery.data?.student_devices],
  );

  const nearbyDevices: NearbyDevice[] = useMemo(
    () =>
      (bluetoothQuery.data?.nearby_devices ?? []).map((device) => ({
        id: device.id,
        name: device.name,
        rssi: device.rssi,
        distance: device.distance,
        lastPing: device.last_ping,
      })),
    [bluetoothQuery.data?.nearby_devices],
  );

  const signalHistory: SignalDataPoint[] = useMemo(
    () =>
      (bluetoothQuery.data?.signal_history ?? []).map((point) => ({
        time: point.time,
        avgSignal: rssiToPercent(point.avg_signal),
        peakSignal: rssiToPercent(point.peak_signal),
        devices: point.devices,
      })),
    [bluetoothQuery.data?.signal_history],
  );

  const events: DeviceEvent[] = bluetoothQuery.data?.events ?? [];
  const connectedCount = bluetoothQuery.data?.connected_students ?? 0;
  const nearbyCount = bluetoothQuery.data?.nearby_students ?? 0;
  const avgSignal =
    bluetoothQuery.data?.average_rssi !== null &&
    bluetoothQuery.data?.average_rssi !== undefined
      ? rssiToPercent(bluetoothQuery.data.average_rssi)
      : 0;
  const isMonitoring = broadcast.status === "ACTIVE";

  return {
    activeSession,
    hasActiveAttendance: Boolean(activeSession),
    teacherDevice,
    broadcast,
    studentDevices,
    nearbyDevices,
    signalHistory,
    events,
    connectedCount,
    nearbyCount,
    avgSignal,
    isMonitoring,
    isLoading: activeQuery.isLoading || bluetoothQuery.isLoading,
    error: bluetoothQuery.error ?? activeQuery.error ?? null,
    toggleMonitoring: async () => {
      if (isMonitoring) {
        await stopMutation.mutateAsync();
      } else {
        await startMutation.mutateAsync();
      }
    },
  };
}

export type BluetoothMonitoring = ReturnType<typeof useBluetoothMonitoring>;
