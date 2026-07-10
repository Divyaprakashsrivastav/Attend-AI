export type RiskStatus = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ProxyRiskFactor {
  code: string;
  reason: string;
  impact: number;
}

export interface ProxyRiskContext {
  attendanceId: string;
  studentId: string;
  sessionId: string;
  joinedAt: Date;
  sessionStartedAt: Date | null;
  deviceFingerprint?: string | null;
  browser?: string | null;
  operatingSystem?: string | null;
  userAgent?: string | null;
  ipAddress?: string | null;
  gpsLatitude?: number | null;
  gpsLongitude?: number | null;
  previousAttendanceCount: number;
  recentAttendanceCount: number;
  averageJoinOffsetSeconds: number | null;
  knownDeviceFingerprints: string[];
  knownBrowsers: string[];
  knownOperatingSystems: string[];
  previousIpAddresses: string[];
  multipleDevices: boolean;
}

export interface ProxyRiskAssessment {
  riskScore: number;
  confidence: number;
  status: RiskStatus;
  reason: string;
  examples: string[];
  factors: ProxyRiskFactor[];
  signalSnapshot: Record<string, unknown>;
}

const ENGINE_VERSION = "risk-engine-v1";

function statusForScore(score: number): RiskStatus {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

export function evaluateProxyRisk(
  context: ProxyRiskContext,
): ProxyRiskAssessment {
  let score = 6;
  const factors: ProxyRiskFactor[] = [];

  const add = (code: string, reason: string, impact: number) => {
    factors.push({ code, reason, impact });
    score += impact;
  };

  const normalizedFp = (context.deviceFingerprint ?? "").trim().toLowerCase();
  const knownFps = new Set(
    context.knownDeviceFingerprints
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
  const normalizedBrowser = (context.browser ?? "").trim();
  const normalizedOs = (context.operatingSystem ?? "").trim();
  const knownBrowsers = new Set(
    context.knownBrowsers.map((item) => item.trim()).filter(Boolean),
  );
  const knownOs = new Set(
    context.knownOperatingSystems.map((item) => item.trim()).filter(Boolean),
  );
  const knownIps = new Set(
    context.previousIpAddresses.map((item) => item.trim()).filter(Boolean),
  );

  if (normalizedFp) {
    if (knownFps.size > 0 && !knownFps.has(normalizedFp)) {
      add("new_device", "Joined from new device", 20);
    } else if (knownFps.size === 0) {
      add("first_device", "No prior device history", 8);
    } else {
      score -= 4;
    }
  } else {
    add("missing_device", "Device fingerprint unavailable", 8);
  }

  if (normalizedBrowser) {
    if (normalizedBrowser.startsWith("Unknown")) {
      add("unknown_browser", "Unknown browser", 12);
    } else if (
      knownBrowsers.size > 0 &&
      !knownBrowsers.has(normalizedBrowser)
    ) {
      add("new_browser", "Joined from new browser", 10);
    }
  } else {
    add("missing_browser", "Browser signal unavailable", 4);
  }

  if (normalizedOs) {
    if (normalizedOs.startsWith("Unknown")) {
      add("unknown_os", "Unknown operating system", 10);
    } else if (knownOs.size > 0 && !knownOs.has(normalizedOs)) {
      add("new_os", "Joined from unfamiliar operating system", 8);
    }
  } else {
    add("missing_os", "Operating system unavailable", 4);
  }

  if (context.ipAddress) {
    if (knownIps.size > 0 && !knownIps.has(context.ipAddress)) {
      add("new_ip", "Joined from new IP address", 10);
    }
  } else {
    add("missing_ip", "IP address unavailable", 6);
  }

  if (context.multipleDevices) {
    add("multiple_devices", "Multiple devices registered", 10);
  }

  let joinOffset = 0;
  if (context.sessionStartedAt) {
    joinOffset = Math.floor(
      (context.joinedAt.getTime() - context.sessionStartedAt.getTime()) / 1000,
    );
  }

  if (context.averageJoinOffsetSeconds !== null) {
    const deviation = Math.abs(
      joinOffset - Math.trunc(context.averageJoinOffsetSeconds),
    );
    if (deviation >= 900) {
      add(
        "timing_very_unusual",
        "Unusual timing compared with prior attendance",
        16,
      );
    } else if (deviation >= 600) {
      add("timing_unusual", "Join timing differs from usual pattern", 10);
    } else if (context.previousAttendanceCount >= 5) {
      score -= 5;
    }
  } else if (context.previousAttendanceCount === 0) {
    add("no_history", "No previous attendance history", 10);
  }

  if (
    context.recentAttendanceCount <= 1 &&
    context.previousAttendanceCount >= 3
  ) {
    add("low_frequency", "Attendance frequency dropped recently", 8);
  }

  score = Math.max(0, Math.min(100, score));

  let confidence = 52;
  if (normalizedFp) confidence += 10;
  if (normalizedBrowser) confidence += 8;
  if (normalizedOs) confidence += 8;
  if (context.ipAddress) confidence += 6;
  if (context.previousAttendanceCount > 0) confidence += 10;
  if (context.averageJoinOffsetSeconds !== null) confidence += 6;
  if (context.gpsLatitude !== null && context.gpsLongitude !== null)
    confidence += 4;
  confidence = Math.max(40, Math.min(99, confidence));

  const status = statusForScore(score);
  const ordered = [...factors].sort((a, b) => b.impact - a.impact);
  const reason =
    ordered[0]?.reason ?? "Pattern matches known attendance behaviour";
  const examples = ordered.slice(0, 4).map((factor) => factor.reason);

  const signalSnapshot = {
    engine_version: ENGINE_VERSION,
    inputs: {
      device_fingerprint: context.deviceFingerprint,
      browser: context.browser,
      operating_system: context.operatingSystem,
      ip_address: context.ipAddress,
      gps:
        context.gpsLatitude !== null && context.gpsLongitude !== null
          ? { latitude: context.gpsLatitude, longitude: context.gpsLongitude }
          : null,
      join_offset_seconds: joinOffset,
    },
    history: {
      previous_attendance_count: context.previousAttendanceCount,
      recent_attendance_count: context.recentAttendanceCount,
      average_join_offset_seconds: context.averageJoinOffsetSeconds,
      multiple_devices: context.multipleDevices,
    },
    factors: ordered.map((factor) => ({
      code: factor.code,
      reason: factor.reason,
      impact: factor.impact,
    })),
    examples,
  };

  return {
    riskScore: score,
    confidence,
    status,
    reason,
    examples,
    factors: ordered,
    signalSnapshot,
  };
}
