/**
 * API base URL for browser fetch calls.
 * All requests use same-origin Next.js API routes under /api/v1.
 */
const configured = process.env.NEXT_PUBLIC_API_URL?.trim();

export const API_BASE_URL = configured ?? "";

export const API_V1 = API_BASE_URL ? `${API_BASE_URL}/api/v1` : "/api/v1";

/** Same-origin WebSocket is not available on Vercel; hooks fall back to polling. */
const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL?.trim() ??
  (typeof window !== "undefined" && API_BASE_URL
    ? API_BASE_URL.replace(/^http/, "ws")
    : "");

export function getAttendanceSessionWsUrl(
  sessionId: string,
  accessToken: string,
): string {
  if (!WS_BASE) return "";
  return `${WS_BASE}/api/v1/ws/attendance/session/${sessionId}?token=${encodeURIComponent(accessToken)}`;
}

export function getNotificationsWsUrl(accessToken: string): string {
  if (!WS_BASE) return "";
  return `${WS_BASE}/api/v1/ws/notifications?token=${encodeURIComponent(accessToken)}`;
}
