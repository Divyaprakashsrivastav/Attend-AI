export const serverConfig = {
  appName: process.env.APP_NAME ?? "AttendAI API",
  appVersion: process.env.APP_VERSION ?? "0.1.0",
  environment: process.env.NODE_ENV ?? "development",
  jwtSecret:
    process.env.JWT_SECRET_KEY ??
    "change-me-in-production-use-openssl-rand-hex-32",
  jwtAlgorithm: "HS256" as const,
  jwtAccessExpireMinutes: Number(
    process.env.JWT_ACCESS_TOKEN_EXPIRE_MINUTES ?? 30,
  ),
  jwtRefreshExpireDays: Number(process.env.JWT_REFRESH_TOKEN_EXPIRE_DAYS ?? 7),
  passwordResetExpireHours: Number(
    process.env.PASSWORD_RESET_TOKEN_EXPIRE_HOURS ?? 1,
  ),
  frontendUrl:
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.FRONTEND_URL ??
    "http://localhost:3000",
  bluetoothServiceUuid:
    process.env.BLUETOOTH_SERVICE_UUID ??
    "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  bluetoothRssiThresholdDefault: Number(
    process.env.BLUETOOTH_RSSI_THRESHOLD_DEFAULT ?? -70,
  ),
  bluetoothDefaultTxPower: Number(
    process.env.BLUETOOTH_DEFAULT_TX_POWER ?? -59,
  ),
  bluetoothDefaultRangeMeters: Number(
    process.env.BLUETOOTH_DEFAULT_RANGE_METERS ?? 10,
  ),
  bluetoothFreshDetectionSeconds: Number(
    process.env.BLUETOOTH_FRESH_DETECTION_SECONDS ?? 30,
  ),
  bluetoothNonceTtlSeconds: Number(
    process.env.BLUETOOTH_NONCE_TTL_SECONDS ?? 300,
  ),
  assignmentUploadDir:
    process.env.ASSIGNMENT_UPLOAD_DIR ?? "./data/assignment_uploads",
  assignmentMaxFiles: Number(process.env.ASSIGNMENT_MAX_FILES ?? 10),
  assignmentMaxFileMb: Number(process.env.ASSIGNMENT_MAX_FILE_MB ?? 20),
  isProduction: process.env.NODE_ENV === "production",
};

export function attendancePublicUrl(): string {
  return serverConfig.frontendUrl.replace(/\/$/, "");
}
