export interface DeviceInfo {
  fingerprint: string;
  browser: string;
  platform: string;
  userAgent: string;
}

function detectBrowser(userAgent: string): string {
  if (userAgent.includes("Edg/")) return "Microsoft Edge";
  if (userAgent.includes("Chrome/") && !userAgent.includes("Chromium")) {
    return "Google Chrome";
  }
  if (userAgent.includes("Firefox/")) return "Mozilla Firefox";
  if (userAgent.includes("Safari/") && !userAgent.includes("Chrome/")) {
    return "Safari";
  }
  return "Unknown Browser";
}

function detectPlatform(userAgent: string): string {
  if (userAgent.includes("Win")) return "Windows";
  if (userAgent.includes("Mac")) return "macOS";
  if (userAgent.includes("Linux")) return "Linux";
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("iPhone") || userAgent.includes("iPad")) return "iOS";
  return "Unknown Platform";
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function collectDeviceInfo(): Promise<DeviceInfo> {
  const userAgent = navigator.userAgent;
  const browser = detectBrowser(userAgent);
  const platform = detectPlatform(userAgent);

  const components = [
    userAgent,
    navigator.language,
    navigator.platform,
    String(screen.width),
    String(screen.height),
    String(screen.colorDepth),
    String(window.devicePixelRatio),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    String(navigator.hardwareConcurrency ?? ""),
    String(navigator.maxTouchPoints ?? 0),
  ];

  const fingerprint = await sha256Hex(components.join("|"));

  return {
    fingerprint,
    browser,
    platform,
    userAgent,
  };
}

export async function readImageAsDataUrl(file: File): Promise<string> {
  const maxBytes = 350_000;
  if (file.size > maxBytes) {
    throw new Error("Profile photo must be under 350 KB");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.readAsDataURL(file);
  });
}
