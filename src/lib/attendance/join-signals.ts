"use client";

import { collectDeviceInfo } from "@/lib/device/fingerprint";
import type { JoinAttendancePayload } from "@/types/attendance-session-live";

export type AttendanceVerificationSignals = Omit<
  JoinAttendancePayload,
  "session_id"
>;

async function getOptionalCoordinates(): Promise<{
  gps_latitude?: number;
  gps_longitude?: number;
}> {
  if (!("geolocation" in navigator)) {
    return {};
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          gps_latitude: position.coords.latitude,
          gps_longitude: position.coords.longitude,
        }),
      () => resolve({}),
      {
        enableHighAccuracy: false,
        maximumAge: 60_000,
        timeout: 2_500,
      },
    );
  });
}

export async function buildAttendanceVerificationSignals(): Promise<AttendanceVerificationSignals> {
  const [deviceInfo, coordinates] = await Promise.all([
    collectDeviceInfo().catch(() => null),
    getOptionalCoordinates(),
  ]);

  return {
    device_fingerprint: deviceInfo?.fingerprint,
    browser: deviceInfo?.browser,
    operating_system: deviceInfo?.platform,
    ...coordinates,
  };
}

export async function buildAttendanceJoinPayload(
  sessionId: string,
): Promise<JoinAttendancePayload> {
  return {
    session_id: sessionId,
    ...(await buildAttendanceVerificationSignals()),
  };
}
