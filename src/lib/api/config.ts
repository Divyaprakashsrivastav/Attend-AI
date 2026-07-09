/**
 * API base URL for browser fetch calls.
 * In development, leave NEXT_PUBLIC_API_URL unset so requests use the
 * same-origin Next.js rewrite proxy (/api/v1 -> FastAPI on port 8002).
 */
const configured = process.env.NEXT_PUBLIC_API_URL?.trim();

export const API_BASE_URL = configured ?? "";

export const API_V1 = API_BASE_URL ? `${API_BASE_URL}/api/v1` : "/api/v1";

const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL?.trim() ??
  (typeof window !== "undefined" && API_BASE_URL
    ? API_BASE_URL.replace(/^http/, "ws")
    : "ws://127.0.0.1:8002");

export function getAttendanceSessionWsUrl(
  sessionId: string,
  accessToken: string,
): string {
  return `${WS_BASE}/api/v1/ws/attendance/session/${sessionId}?token=${encodeURIComponent(accessToken)}`;
}

export function getNotificationsWsUrl(accessToken: string): string {
  return `${WS_BASE}/api/v1/ws/notifications?token=${encodeURIComponent(accessToken)}`;
}
