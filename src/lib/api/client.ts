import { API_V1 } from "@/lib/api/config";
import { parseApiError } from "@/lib/api/errors";
import type { AuthResponse, AuthTokens, AuthUser } from "@/types/auth";

type TokenGetter = () => {
  accessToken: string | null;
  refreshToken: string | null;
};

type TokenSetter = (tokens: AuthTokens | null) => void;

let getTokens: TokenGetter = () => ({ accessToken: null, refreshToken: null });
let setTokens: TokenSetter = () => undefined;
let refreshPromise: Promise<AuthTokens | null> | null = null;

export function configureApiAuth(getters: TokenGetter, setters: TokenSetter) {
  getTokens = getters;
  setTokens = setters;
}

async function refreshAccessToken(): Promise<AuthTokens | null> {
  const { refreshToken } = getTokens();
  if (!refreshToken) return null;

  const response = await fetch(`${API_V1}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) {
    setTokens(null);
    return null;
  }

  const data = (await response.json()) as AuthTokens;
  setTokens(data);
  return data;
}

async function getValidAccessToken(): Promise<string | null> {
  const { accessToken } = getTokens();
  if (accessToken) return accessToken;

  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  const tokens = await refreshPromise;
  return tokens?.access_token ?? null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const accessToken = await getValidAccessToken();
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (!headers.has("Content-Type") && options.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_V1}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retry && accessToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.access_token) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiFetchBlob(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<{ blob: Blob; filename: string | null }> {
  const accessToken = await getValidAccessToken();
  const headers = new Headers(options.headers);

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_V1}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retry && accessToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.access_token) {
      return apiFetchBlob(path, options, false);
    }
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const disposition = response.headers.get("Content-Disposition");
  const filenameMatch = disposition?.match(/filename="?([^"]+)"?/i);
  return {
    blob: await response.blob(),
    filename: filenameMatch?.[1] ?? null,
  };
}

export async function apiUpload<T>(
  path: string,
  body: FormData,
  onProgress?: (progress: number) => void,
): Promise<T> {
  const accessToken = await getValidAccessToken();

  return await new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_V1}${path}`);
    if (accessToken) {
      xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = async () => {
      const response = new Response(xhr.responseText, {
        status: xhr.status,
        headers: {
          "Content-Type": xhr.getResponseHeader("Content-Type") ?? "",
        },
      });

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(await parseApiError(response));
        return;
      }

      if (xhr.status === 204) {
        resolve(undefined as T);
        return;
      }

      resolve(JSON.parse(xhr.responseText) as T);
    };

    xhr.onerror = () => {
      reject(
        new Error("Upload failed. Please check your connection and try again."),
      );
    };

    xhr.send(body);
  });
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiGet<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "GET" });
}

export async function apiGetPublic<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_V1}${path}`, {
      method: "GET",
    });
  } catch {
    throw new Error(
      "Unable to reach the API server. Start the backend in another terminal: npm run dev:api",
    );
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  return (await response.json()) as T;
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function apiDelete<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "DELETE" });
}

export async function apiPostPublic<T>(
  path: string,
  body: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_V1}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Unable to reach the API server. Start the backend in another terminal: npm run dev:api",
    );
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  return (await response.json()) as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiPostPublic<AuthResponse>("/auth/login", { email, password }),

  register: (payload: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: string;
    institution_name: string;
    roll_number?: string;
    employee_id?: string;
    department?: string;
    semester?: number;
    section?: string;
  }) => apiPostPublic<AuthResponse>("/auth/register", payload),

  refresh: (refresh_token: string) =>
    apiPostPublic<AuthTokens>("/auth/refresh", { refresh_token }),

  logout: (refresh_token: string | null) =>
    apiPostPublic<{ message: string }>("/auth/logout", { refresh_token }),

  forgotPassword: (email: string) =>
    apiPost<{ message: string; reset_url?: string | null }>(
      "/auth/forgot-password",
      { email },
    ),

  resetPassword: (token: string, password: string) =>
    apiPost<{ message: string }>("/auth/reset-password", {
      token,
      password,
    }),

  me: () => apiGet<AuthUser>("/auth/me"),
};
