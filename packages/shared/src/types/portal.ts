import type { InvitationContent } from "./invitation";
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
  /** A paid online order not published yet: preparation mode (docs/features/16-pemesanan-online.md rule 17). */
  preparing: boolean;
  /** https://domain.com/preview/<token>: how it looks before it is published. */
  previewUrl: string | null;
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

/** GET /api/portal/:token/content (docs/features/15-konten-customer.md §7). */
export interface PortalContent {
  categoryCode: string;
  templateSlug: string;
  content: InvitationContent;
  effectiveStatus: EffectiveStatus;
  /** BERAKHIR: shown, never saved. */
  readOnly: boolean;
  /** Send back when saving content or settings. */
  updatedAt: string;
}

/** GET /api/portal/:token/settings */
export interface PortalSettings {
  title: string;
  slug: string;
  /** true once the invitation was ever active (docs/features/04-undangan.md rule 5). */
  slugLocked: boolean;
  /** ISO timestamp, set by the admin; the RSVP deadline may not pass it. */
  endsAt: string | null;
  rsvpDeadline: string | null;
  rsvpMaxPax: number;
  musicId: string | null;
  musicEnabled: boolean;
  readOnly: boolean;
  updatedAt: string;
}

/** One choice of GET /api/portal/:token/music: active music, plus the saved one if inactive. */
export interface PortalMusicOption {
  id: string;
  title: string;
  url: string;
  isActive: boolean;
}
