import { authService } from "@/server/auth/auth-service";
import { decodeToken } from "@/server/auth/security";
import type { AuthUser } from "@/server/auth/types";
import { UnauthorizedError } from "@/server/errors";

export function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice("Bearer ".length).trim();
  return token || null;
}

export async function requireUser(request: Request): Promise<AuthUser> {
  const token = getBearerToken(request);
  if (!token) {
    throw new UnauthorizedError("Not authenticated");
  }

  let payload;
  try {
    payload = decodeToken(token);
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  if (payload.type !== "access") {
    throw new UnauthorizedError("Invalid token type");
  }

  const userId = payload.sub;
  if (!userId || typeof userId !== "string") {
    throw new UnauthorizedError("Invalid token subject");
  }

  return authService.getCurrentUser(userId);
}
