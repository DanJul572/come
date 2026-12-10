import type { ApiErrorBody, ApiErrorCode, ApiErrorDetail, ApiSuccessBody } from "@come/shared";

/** Every failed API call becomes this error, so UI code handles failures one way. */
export class ApiError extends Error {
  readonly status: number;
  /** NETWORK_ERROR = the request never reached the server (offline, server down). */
  readonly code: ApiErrorCode | "NETWORK_ERROR";
  readonly details: ApiErrorDetail[];
  /** Facts that are not about a field, e.g. the portal's remainingAttempts or lockedUntil. */
  readonly meta: Record<string, unknown>;

  constructor(
    status: number,
    code: ApiErrorCode | "NETWORK_ERROR",
    message: string,
    details: ApiErrorDetail[] = [],
    meta: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.meta = meta;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Calls the API from the BROWSER. `path` is relative to /api, e.g. apiRequest("/auth/me").
 * Returns the `data` field of a successful response, or throws ApiError.
 * A FormData body is sent as multipart (the browser sets the boundary); anything else as JSON.
 */
export async function apiRequest<T>(path: string, { method = "GET", body, signal }: RequestOptions = {}): Promise<T> {
  const multipart = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined || multipart ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      credentials: "same-origin", // send the session cookie (same origin only)
      cache: "no-store", // admin data must always be fresh
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }

  if (response.status === 204) return undefined as T;

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (payload as Partial<ApiErrorBody> | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "INTERNAL_ERROR",
      error?.message ?? "Terjadi kesalahan. Silakan coba lagi.",
      error?.details ?? [],
      error?.meta ?? {},
    );
  }
  return (payload as ApiSuccessBody<T>).data;
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status);
}
