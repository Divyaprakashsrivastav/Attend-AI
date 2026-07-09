export const DEFAULT_BLUETOOTH_SERVICE_UUID =
  process.env.NEXT_PUBLIC_BLUETOOTH_SERVICE_UUID ??
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e";

export const TEACHER_BEACON_NOT_FOUND_MESSAGE =
  "Teacher Bluetooth beacon not found. Move closer and try again.";

export type BluetoothLEScanLike = {
  stop?: () => void;
};

export type BluetoothDeviceLike = {
  id?: string;
  name?: string | null;
};

export type BluetoothAdvertisingEventLike = Event & {
  device?: BluetoothDeviceLike;
  rssi?: number;
  txPower?: number;
};

export type BluetoothLEScanFilter = {
  services?: string[];
  name?: string;
  namePrefix?: string;
};

export type WebBluetoothNavigator = EventTarget & {
  requestLEScan?: (options: {
    filters?: BluetoothLEScanFilter[];
    acceptAllAdvertisements?: boolean;
    keepRepeatedDevices?: boolean;
  }) => Promise<BluetoothLEScanLike>;
};

export function normalizeBluetoothUuid(uuid: string): string {
  return uuid.trim().toLowerCase();
}

export function resolveServiceUuid(apiUuid?: string | null): string {
  const value = apiUuid?.trim() || DEFAULT_BLUETOOTH_SERVICE_UUID;
  return normalizeBluetoothUuid(value);
}

export function getWebBluetooth(): WebBluetoothNavigator | null {
  return (
    (navigator as Navigator & { bluetooth?: WebBluetoothNavigator })
      .bluetooth ?? null
  );
}

export function estimateBleDistance(rssi: number, txPower: number): number {
  const exponent = 2;
  return Number((10 ** ((txPower - rssi) / (10 * exponent))).toFixed(2));
}

export function resolveAdvertisedDeviceName(
  deviceName: string | null | undefined,
  fallback = "Teacher BLE Beacon",
): string {
  const trimmed = deviceName?.trim();
  return trimmed || fallback;
}

export async function startServiceUuidScan(
  serviceUuid: string,
): Promise<BluetoothLEScanLike> {
  const bluetooth = getWebBluetooth();
  if (!bluetooth?.requestLEScan) {
    throw new Error(
      "Web Bluetooth is not supported in this browser. Use Chrome or Edge on a compatible device.",
    );
  }

  return bluetooth.requestLEScan({
    filters: [{ services: [resolveServiceUuid(serviceUuid)] }],
    keepRepeatedDevices: true,
  });
}
