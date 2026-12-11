/**
 * API response contract shared by the API (producer) and the web app (consumer).
 * See docs/01-arsitektur.md §4.
 */

export type ApiErrorCode =
  | "INVALID_JSON"
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  /** The record changed since the form loaded it (another admin saved first). */
  | "EDIT_CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "RATE_LIMITED"
  /** Customer portal (docs/features/11-portal-customer.md §7). */
  | "INVALID_PIN"
  | "LOCKED"
  | "PORTAL_CLOSED"
  /** Online orders (docs/features/16-pemesanan-online.md): no gateway set up (503), or it failed (502). */
  | "ONLINE_ORDER_DISABLED"
  | "GATEWAY_ERROR"
  | "INTERNAL_ERROR";

export interface ApiErrorDetail {
  /** Dot-separated path of the invalid field, e.g. "newPassword". */
  path: string;
  message: string;
  /** Invitation content only: the section the field belongs to, e.g. "acara". */
  section?: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    /** Extra facts about the error that are not about a field, e.g. the portal's lockedUntil. */
    meta?: Record<string, unknown>;
  };
}

export interface ApiSuccessBody<T> {
  data: T;
}
