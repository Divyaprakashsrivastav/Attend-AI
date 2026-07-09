import { ApiError } from "@/lib/api/errors";

export function getSessionLookupError(error: unknown): {
  title: string;
  message: string;
} {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return {
        title: "Session not found",
        message: "No attendance session matches this QR code.",
      };
    }

    if (error.status === 410) {
      const detail = error.message.toLowerCase();
      if (detail.includes("ended")) {
        return {
          title: "Session ended",
          message: "The teacher has ended this attendance session.",
        };
      }
      return {
        title: "Session expired",
        message: "This attendance session is past its expiration time.",
      };
    }

    if (error.status >= 500) {
      return {
        title: "Unable to verify session",
        message: "The server could not verify this session. Try again shortly.",
      };
    }
  }

  return {
    title: "Unable to reach session",
    message:
      error instanceof Error
        ? error.message
        : "Check your connection and try again.",
  };
}

export function isLoopbackJoinUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /localhost|127\.0\.0\.1/i.test(url);
}
