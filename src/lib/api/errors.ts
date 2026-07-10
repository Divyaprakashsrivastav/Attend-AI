import type { ApiErrorBody } from "@/types/auth";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function formatValidationDetail(detail: ApiErrorBody["detail"]): string | null {
  if (!detail) return null;
  if (typeof detail === "string") return detail;
  if (!Array.isArray(detail)) return null;
  return detail
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "msg" in item) {
        return String(item.msg);
      }
      return null;
    })
    .filter(Boolean)
    .join(". ");
}

export async function parseApiError(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | null = null;
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    // ignore
  }

  const validationMessage = formatValidationDetail(body?.detail);
  const message =
    body?.error?.message ??
    validationMessage ??
    (response.status === 0
      ? "Unable to reach the server. Check your connection and try again."
      : `Request failed with status ${response.status}`);

  return new ApiError(message, response.status, body?.error?.code);
}

export function getRegisterFieldFromErrorCode(
  code?: string,
): keyof import("@/lib/validations/auth").RegisterFormValues | null {
  switch (code) {
    case "duplicate_email":
      return "email";
    case "duplicate_roll_number":
      return "rollNumber";
    case "duplicate_employee_id":
      return "employeeId";
    default:
      return null;
  }
}
