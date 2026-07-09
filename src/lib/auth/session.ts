const ACCESS_COOKIE = "attendai-access-token";
const AUTH_FLAG_COOKIE = "attendai-authenticated";
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 60 * 30;

const cookieOptions = "path=/; SameSite=Lax";

function getTokenTtlSeconds(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const json = atob(padded);
    const decoded = JSON.parse(json) as { exp?: number };
    if (!decoded.exp) return null;
    return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000));
  } catch {
    return null;
  }
}

export function setAuthCookies(accessToken: string) {
  if (typeof document === "undefined") return;
  const maxAgeSeconds =
    getTokenTtlSeconds(accessToken) ?? DEFAULT_ACCESS_TOKEN_TTL_SECONDS;
  document.cookie = `${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; ${cookieOptions}; max-age=${maxAgeSeconds}`;
  document.cookie = `${AUTH_FLAG_COOKIE}=1; ${cookieOptions}; max-age=${maxAgeSeconds}`;
}

export function clearAuthCookies() {
  if (typeof document === "undefined") return;
  document.cookie = `${ACCESS_COOKIE}=; ${cookieOptions}; max-age=0`;
  document.cookie = `${AUTH_FLAG_COOKIE}=; ${cookieOptions}; max-age=0`;
}

export function getAccessTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${ACCESS_COOKIE}=`));
  if (!match) return null;
  return decodeURIComponent(match.split("=")[1] ?? "");
}

/** Restore access token from cookie when localStorage session is missing. */
export function syncAccessTokenFromCookie(): string | null {
  const cookieToken = getAccessTokenFromCookie();
  if (!cookieToken) return null;
  return cookieToken;
}
