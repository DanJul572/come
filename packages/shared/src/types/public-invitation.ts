import type { RsvpAttendance } from "../schemas/rsvp";
import type { EffectiveStatus } from "../invitation/status";
import type { PublicWishes } from "./wish";

/**
 * Responses of the public endpoints (docs/features/07-tampilan-undangan.md §9):
 * GET /api/public/invitations/:slug, /api/public/preview/:token, /api/public/demo/:templateSlug.
 *
 * Built field by field (an allow-list): internal data such as the customer's name and
 * phone, tokens, the PIN, prices, the WhatsApp message and disabled sections can never
 * reach the browser by accident (rules 1–2).
 */

/** Link preview data. `image` is a path on this site; the web turns it into a full URL. */
export interface PublicOg {
  title: string;
  description: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
}

/** Everything a page needs to draw the invitation with its template. */
export interface PublicInvitationView {
  view: "invitation";
  /** Effective status; the public page only ever gets AKTIF, the preview any status. */
  status: EffectiveStatus;
  categoryCode: string;
  /** Template to draw with: the invitation's own, or the one in the demo URL. */
  templateSlug: string;
  /** null for the demo, which has no slug. */
  slug: string | null;
  /** e.g. "Budi & Ani"; empty while the names are not filled in. */
  title: string;
  /** Data of the ENABLED sections only, keyed by section, without { enabled, data }. */
  content: Record<string, unknown>;
  /** Background music; null = none (switched off or not chosen). */
  music: { url: string } | null;
  rsvp: {
    /** false = the form shows "Konfirmasi kehadiran sudah ditutup". */
    open: boolean;
    maxPax: number;
  };
  /**
   * The first page of wishes (docs/features/17-ucapan.md rule 16); null when the wishes
   * section is disabled.
   */
  wishes: PublicWishes | null;
  /**
   * The registered guest of ?g= (fitur 08); null when there is no valid code. `rsvp` is
   * the guest's previous answer, to fill the form again (docs/features/09-rsvp.md rule 8);
   * `wish` the guest's own wish, even a hidden one (docs/features/17-ucapan.md rule 5).
   */
  guest: {
    name: string;
    code: string;
    rsvp: { attendance: RsvpAttendance; pax: number } | null;
    wish: { message: string } | null;
  } | null;
  og: PublicOg;
}

/**
 * The invitation exists but is not shown: "inactive" (NONAKTIF), "ended" (BERAKHIR), or
 * "unavailable" (its template was removed from code). Only the title is sent.
 */
export interface PublicInvitationClosed {
  view: "inactive" | "ended" | "unavailable";
  /** e.g. "Budi & Ani"; may be empty. */
  title: string;
  /** e.g. "The Wedding of Budi & Ani", for <title> and og:title. */
  pageTitle: string;
}

export type PublicInvitationResult = PublicInvitationView | PublicInvitationClosed;
