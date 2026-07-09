"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { bluetoothAttendanceApi } from "@/lib/api/bluetooth-attendance";
import {
  estimateBleDistance,
  getWebBluetooth,
  resolveAdvertisedDeviceName,
  resolveServiceUuid,
  startServiceUuidScan,
  TEACHER_BEACON_NOT_FOUND_MESSAGE,
  type BluetoothAdvertisingEventLike,
  type BluetoothLEScanLike,
} from "@/lib/bluetooth/web-bluetooth-scan";

export type BluetoothVerificationState =
  | "waiting"
  | "scanning"
  | "permission_required"
  | "teacher_found"
  | "verification_failed"
  | "verified_successfully";

export function useSessionBluetoothVerification(
  sessionId: string | null,
  options?: { enabled?: boolean },
) {
  const isEnabled = options?.enabled ?? true;
  const queryClient = useQueryClient();
  const scanRef = useRef<BluetoothLEScanLike | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const handlerRef = useRef<EventListener | null>(null);
  const [verificationState, setVerificationState] =
    useState<BluetoothVerificationState>("waiting");
  const [message, setMessage] = useState(
    "Click Verify Bluetooth to detect the teacher's nearby device.",
  );
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [signalStrength, setSignalStrength] = useState<number | null>(null);
  const [estimatedDistanceMeters, setEstimatedDistanceMeters] = useState<
    number | null
  >(null);

  const statusQuery = useQuery({
    queryKey: ["attendance", "bluetooth", "verification-status", sessionId],
    queryFn: () => bluetoothAttendanceApi.getVerificationStatus(sessionId!),
    enabled: Boolean(sessionId) && isEnabled,
    refetchInterval: sessionId && isEnabled ? 3_000 : false,
  });

  const stopScan = useCallback(() => {
    const bluetooth = getWebBluetooth();
    if (handlerRef.current && bluetooth) {
      bluetooth.removeEventListener(
        "advertisementreceived",
        handlerRef.current,
      );
      handlerRef.current = null;
    }
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    scanRef.current?.stop?.();
    scanRef.current = null;
  }, []);

  const verifyMutation = useMutation({
    mutationFn: (payload: {
      session_id: string;
      device_name?: string;
      device_identifier?: string;
      rssi: number;
      tx_power?: number;
      estimated_distance_meters?: number;
      detected_at?: string;
      payload?: Record<string, unknown>;
    }) => bluetoothAttendanceApi.verifyBluetooth(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["attendance", "bluetooth", "verification-status", sessionId],
        data,
      );
      if (data.bluetooth_verified && data.eligibility_status === "ELIGIBLE") {
        setVerificationState("verified_successfully");
        setMessage("Verified successfully. Preparing face verification...");
      } else {
        setVerificationState("verification_failed");
        setMessage(data.reason || TEACHER_BEACON_NOT_FOUND_MESSAGE);
      }
    },
    onError: (error: Error) => {
      setVerificationState("verification_failed");
      setMessage(error.message);
      toast.error(error.message);
    },
  });
  const submitVerification = verifyMutation.mutate;
  const isSubmittingVerification = verifyMutation.isPending;

  const currentStatus = statusQuery.data ?? null;
  const serviceUuid = resolveServiceUuid(currentStatus?.service_uuid);

  useEffect(() => {
    if (!currentStatus) return;
    if (currentStatus.bluetooth_verified) {
      setVerificationState("verified_successfully");
      setMessage("Verified successfully. Preparing face verification...");
      setDeviceName(currentStatus.device_name);
      setSignalStrength(currentStatus.signal_strength);
      setEstimatedDistanceMeters(currentStatus.estimated_distance_meters);
      stopScan();
      return;
    }

    if (currentStatus.status !== "ACTIVE") {
      setVerificationState("waiting");
      setMessage(
        currentStatus.reason ||
          "Waiting for the teacher's Bluetooth verification device.",
      );
      stopScan();
      return;
    }

    if (verificationState === "waiting") {
      setMessage(
        currentStatus.reason ||
          "Click Verify Bluetooth to detect the teacher's nearby device.",
      );
    }
  }, [currentStatus, stopScan, verificationState]);

  useEffect(() => {
    return () => {
      stopScan();
    };
  }, [stopScan]);

  const startVerification = useCallback(async () => {
    if (!sessionId) return;

    if (!getWebBluetooth()?.requestLEScan) {
      setVerificationState("verification_failed");
      setMessage(
        "Web Bluetooth is not supported in this browser. Use Chrome or Edge on a compatible device.",
      );
      return;
    }

    if (!currentStatus || currentStatus.status !== "ACTIVE") {
      setVerificationState("waiting");
      setMessage(
        currentStatus?.reason ||
          "Waiting for the teacher's Bluetooth verification device.",
      );
      return;
    }

    stopScan();

    try {
      setVerificationState("scanning");
      setMessage("Requesting Bluetooth permission...");
      scanRef.current = await startServiceUuidScan(serviceUuid);

      setVerificationState("scanning");
      setMessage("Scanning for the teacher Bluetooth beacon...");

      timeoutRef.current = window.setTimeout(() => {
        stopScan();
        setVerificationState("verification_failed");
        setMessage(TEACHER_BEACON_NOT_FOUND_MESSAGE);
      }, 15_000);

      const onAdvertisement = (event: Event) => {
        const reading = event as BluetoothAdvertisingEventLike;
        if (typeof reading.rssi !== "number") {
          return;
        }

        stopScan();
        const foundName = resolveAdvertisedDeviceName(reading.device?.name);
        setVerificationState("teacher_found");
        setMessage("Teacher device found. Confirming verification...");
        setDeviceName(foundName);
        setSignalStrength(reading.rssi);

        const txPower =
          typeof reading.txPower === "number"
            ? reading.txPower
            : (currentStatus.tx_power ?? -59);
        const distance = estimateBleDistance(reading.rssi, txPower);
        setEstimatedDistanceMeters(distance);

        submitVerification({
          session_id: sessionId,
          device_name: foundName,
          device_identifier: reading.device?.id,
          rssi: reading.rssi,
          tx_power: txPower,
          estimated_distance_meters: distance,
          detected_at: new Date().toISOString(),
          payload: {
            source: "session_bluetooth_verification",
            matched_service_uuid: true,
            service_uuid: serviceUuid,
          },
        });
      };

      handlerRef.current = onAdvertisement as EventListener;
      const bluetooth = getWebBluetooth();
      bluetooth?.addEventListener("advertisementreceived", handlerRef.current);
    } catch (error) {
      const rawMessage =
        error instanceof Error
          ? error.message
          : "Bluetooth verification failed";
      if (/permission|user|gesture|denied/i.test(rawMessage)) {
        setVerificationState("permission_required");
        setMessage(
          "Bluetooth permission is required. Approve the browser prompt and try again.",
        );
      } else {
        setVerificationState("verification_failed");
        setMessage(rawMessage);
      }
    }
  }, [currentStatus, serviceUuid, sessionId, stopScan, submitVerification]);

  const progress = useMemo(() => {
    switch (verificationState) {
      case "waiting":
        return 20;
      case "permission_required":
        return 35;
      case "scanning":
        return 65;
      case "teacher_found":
        return 85;
      case "verified_successfully":
        return 100;
      case "verification_failed":
      default:
        return 15;
    }
  }, [verificationState]);

  return {
    status: currentStatus,
    isLoading: statusQuery.isLoading,
    isVerifying: isSubmittingVerification || verificationState === "scanning",
    verificationState,
    message,
    progress,
    deviceName,
    signalStrength,
    estimatedDistanceMeters,
    startVerification,
  };
}
