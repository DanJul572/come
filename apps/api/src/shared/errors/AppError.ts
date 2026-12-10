import { PORTAL_CLOSED_MESSAGE, type ApiErrorCode, type ApiErrorDetail } from "@come/shared";

/**
 * An EXPECTED error with a known HTTP status and a message that is safe to show to
 * the user. Code anywhere can `throw` it; the errorHandler turns it into the standard
 * JSON error response. Anything that is NOT an AppError is treated as a bug (500).
 */
export class AppError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: ApiErrorDetail[] | undefined;
  /** Facts that are not about a field, sent as `error.meta` (e.g. the portal's lockedUntil). */
  readonly meta: Record<string, unknown> | undefined;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: ApiErrorDetail[],
    meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.meta = meta;
  }

  static unauthenticated(message = "Silakan login terlebih dahulu") {
    return new AppError(401, "UNAUTHENTICATED", message);
  }

  static forbidden(message = "Akses ditolak") {
    return new AppError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Data tidak ditemukan") {
    return new AppError(404, "NOT_FOUND", message);
  }

  static conflict(message: string) {
    return new AppError(409, "CONFLICT", message);
  }

  /** Validation failure of a single field, shaped like a Zod error so the form can show it under that field. */
  static invalidField(path: string, message: string) {
    return new AppError(422, "VALIDATION_ERROR", message, [{ path, message }]);
  }

  static rateLimited(message: string) {
    return new AppError(429, "RATE_LIMITED", message);
  }

  /** The customer portal of a draft or inactive invitation (docs/features/11-portal-customer.md rule 9). */
  static portalClosed() {
    return new AppError(403, "PORTAL_CLOSED", PORTAL_CLOSED_MESSAGE);
  }
}
