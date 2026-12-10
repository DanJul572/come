import type { EffectiveStatus } from "../invitation/status";

/**
 * GET /api/portal/:token (docs/features/11-portal-customer.md §7). Only after a correct
 * PIN; no price, payment, customer or admin data (rule 11).
 */
export interface PortalInfo {
  title: string;
  /** https://domain.com/<slug> */
  publicUrl: string;
  effectiveStatus: EffectiveStatus;
  /** ISO timestamp. */
  endsAt: string | null;
  /** YYYY-MM-DD */
  eventDate: string | null;
  /** BERAKHIR: everything is view only (rule 9). */
  readOnly: boolean;
}

/** POST /api/admin/invitations/:id/portal/regenerate-pin */
export interface PortalPinResult {
  pin: string;
}

/** `error.meta` of 401 INVALID_PIN and 429 LOCKED. */
export interface PortalLoginErrorMeta {
  remainingAttempts?: number;
  /** ISO timestamp. */
  lockedUntil?: string;
}
