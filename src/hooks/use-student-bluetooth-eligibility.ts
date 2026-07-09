"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { bluetoothAttendanceApi } from "@/lib/api/bluetooth-attendance";
import {
  estimateBleDistance,
  getWebBluetooth,
  resolveAdvertisedDeviceName,
  resolveServiceUuid,
  startServiceUuidScan,
  type BluetoothAdvertisingEventLike,
  type BluetoothLEScanLike,
} from "@/lib/bluetooth/web-bluetooth-scan";
import type { BluetoothStudentStatus } from "@/types/bluetooth-monitoring";

type ScanStatus =
  | "unsupported"
  | "idle"
  | "starting"
  | "scanning"
  | "found"
  | "permission_required"
  | "error";

export function useStudentBluetoothEligibility(sessionId: string | null) {
  const queryClient = useQueryClient();
  const stopScanRef = useRef<BluetoothLEScanLike | null>(null);
  const lastReportAtRef = useRef(0);
  const [scanStatus, setScanStatus] = useState<ScanStatus>("idle");
  const [scanMessage, setScanMessage] = useState<string>(
    "Waiting for Bluetooth eligibility to start",
  );
  const [localReading, setLocalReading] = useState<{
    deviceName: string | null;
    rssi: number | null;
    estimatedDistanceMeters: number | null;
  }>({
    deviceName: null,
    rssi: null,
    estimatedDistanceMeters: null,
  });

  const statusQuery = useQuery({
    queryKey: ["attendance", "bluetooth", "student", sessionId],
    queryFn: () => bluetoothAttendanceApi.getStudentStatus(sessionId!),
    enabled: Boolean(sessionId),
    refetchInterval: sessionId ? 3_000 : false,
  });

  const reportMutation = useMutation({
    mutationFn: (payload: {
      session_id: string;
      device_name?: string;
      device_identifier?: string;
      rssi: number;
      tx_power?: number;
      estimated_distance_meters?: number;
      detected_at?: string;
      payload?: Record<string, unknown>;
    }) => bluetoothAttendanceApi.reportDetection(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["attendance", "bluetooth", "student", sessionId],
        data,
      );
    },
  });
  const reportDetection = reportMutation.mutate;
  const isReporting = reportMutation.isPending;
  const reportError = reportMutation.error;

  const serviceUuid = resolveServiceUuid(statusQuery.data?.service_uuid);

  const startScanning = useCallback(async () => {
    if (!sessionId) return;
    if (!getWebBluetooth()?.requestLEScan) {
      setScanStatus("unsupported");
      setScanMessage("Web Bluetooth scanning is not supported in this browser");
      return;
    }

    if (stopScanRef.current) {
      setScanStatus("scanning");
      setScanMessage("Scanning for teacher BLE beacon");
      return;
    }

    try {
      setScanStatus("starting");
      setScanMessage("Requesting Bluetooth scan access");
      stopScanRef.current = await startServiceUuidScan(serviceUuid);
      setScanStatus("scanning");
      setScanMessage("Scanning for teacher BLE beacon");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Bluetooth scan unavailable";
      if (/gesture|permission|user/i.test(message)) {
        setScanStatus("permission_required");
        setScanMessage("Tap enable to grant Bluetooth scanning access");
      } else {
        setScanStatus("error");
        setScanMessage(message);
      }
    }
  }, [serviceUuid, sessionId]);

  useEffect(() => {
    if (!sessionId || statusQuery.data?.status !== "ACTIVE") return;
    void startScanning();
  }, [sessionId, startScanning, statusQuery.data?.status]);

  useEffect(() => {
    const bluetooth = getWebBluetooth();
    if (!sessionId || !bluetooth) return;

    const onAdvertisement = (event: Event) => {
      const reading = event as BluetoothAdvertisingEventLike;
      const status = statusQuery.data;
      if (status?.status !== "ACTIVE") {
        return;
      }
      if (typeof reading.rssi !== "number") {
        return;
      }

      const deviceName = resolveAdvertisedDeviceName(reading.device?.name);
      const txPower =
        typeof reading.txPower === "number"
          ? reading.txPower
          : (status?.tx_power ?? -59);
      const distance = estimateBleDistance(reading.rssi, txPower);
      const now = Date.now();

      setLocalReading({
        deviceName,
        rssi: reading.rssi,
        estimatedDistanceMeters: distance,
      });
      setScanStatus("found");
      setScanMessage("Teacher device found");

      if (now - lastReportAtRef.current < 3_000 || isReporting) {
        return;
      }
      lastReportAtRef.current = now;

      reportDetection({
        session_id: sessionId,
        device_name: deviceName,
        device_identifier: reading.device?.id,
        rssi: reading.rssi,
        tx_power: txPower,
        estimated_distance_meters: distance,
        detected_at: new Date().toISOString(),
        payload: {
          source: "web_bluetooth_scan",
          matched_service_uuid: true,
          service_uuid: serviceUuid,
        },
      });
    };

    bluetooth.addEventListener(
      "advertisementreceived",
      onAdvertisement as EventListener,
    );
    return () => {
      bluetooth.removeEventListener(
        "advertisementreceived",
        onAdvertisement as EventListener,
      );
    };
  }, [isReporting, reportDetection, serviceUuid, sessionId, statusQuery.data]);

  useEffect(() => {
    return () => {
      stopScanRef.current?.stop?.();
      stopScanRef.current = null;
    };
  }, []);

  useEffect(() => {
    const status = statusQuery.data;
    if (!status) return;
    if (status.status !== "ACTIVE") {
      stopScanRef.current?.stop?.();
      stopScanRef.current = null;
      setScanMessage(status.reason);
      setScanStatus("idle");
    } else if (scanStatus === "idle") {
      setScanMessage("Scanning for teacher BLE beacon");
    }
  }, [scanStatus, statusQuery.data]);

  useEffect(() => {
    if (reportError instanceof Error) {
      toast.error(reportError.message);
    }
  }, [reportError]);

  const mergedStatus: BluetoothStudentStatus | null = statusQuery.data ?? null;
  const eligibilityLabel = mergedStatus?.eligibility_status ?? "NOT_ELIGIBLE";

  return {
    status: mergedStatus,
    isLoading: statusQuery.isLoading,
    isSupported: scanStatus !== "unsupported",
    scanStatus,
    scanMessage,
    startScanning,
    deviceName: localReading.deviceName ?? mergedStatus?.device_name ?? null,
    rssi: localReading.rssi ?? mergedStatus?.rssi ?? null,
    estimatedDistanceMeters:
      localReading.estimatedDistanceMeters ??
      mergedStatus?.estimated_distance_meters ??
      null,
    eligibilityStatus: eligibilityLabel,
  };
}
