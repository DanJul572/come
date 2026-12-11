import type { OrderStatus } from "../order/constants";
import type { SectionEntry } from "../categories/types";
import type { EffectiveStatus, InvitationStatus } from "../invitation/status";

/** API response shapes of the invitation endpoints (docs/features/04-undangan.md §7). */

/** `invitations.content`: one { enabled, data } entry per section of the category. */
export type InvitationContent = Record<string, SectionEntry<unknown>>;

/** One row of GET /api/admin/invitations. */
export interface InvitationListItem {
  id: string;
  /** e.g. "Budi & Ani"; empty while the names are not filled in. */
  title: string;
  slug: string;
  categoryCode: string;
  categoryLabel: string;
  templateSlug: string;
  templateName: string;
  /** false = the template was removed from code; the invitation cannot be shown (rule 12). */
  templateAvailable: boolean;
  status: InvitationStatus;
  effectiveStatus: EffectiveStatus;
  source: InvitationSource;
  /** Main event date, YYYY-MM-DD. */
  eventDate: string | null;
  /** ISO moment (23:59:59 WIB of the chosen day). */
  endsAt: string | null;
  customerName: string | null;
  createdAt: string;
}

export interface InvitationListPage {
  items: InvitationListItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** GET /api/admin/invitations/:id and GET /api/admin/categories/:code/demo */
export interface InvitationDetail {
  id: string;
  isDemo: boolean;
  categoryCode: string;
  categoryLabel: string;
  /** null for the demo invitation (its template comes from the demo URL). */
  templateSlug: string | null;
  templateName: string | null;
  templateAvailable: boolean;
  /** null for the demo invitation. */
  slug: string | null;
  /** true once the invitation was ever activated: the slug can no longer change (rule 5). */
  slugLocked: boolean;
  title: string;
  eventDate: string | null;
  content: InvitationContent;
  status: InvitationStatus;
  effectiveStatus: EffectiveStatus;
  endsAt: string | null;
  activatedAt: string | null;
  rsvpDeadline: string | null;
  rsvpMaxPax: number;
  musicId: string | null;
  musicEnabled: boolean;
  customerName: string | null;
  /** Normalized, e.g. "6281234567890". */
  customerPhone: string | null;
  /** https://domain.com/preview/<token>; null for the demo invitation. */
  previewUrl: string | null;
  /** https://domain.com/<slug>; null for the demo invitation. */
  publicUrl: string | null;
  /** Payments recorded for it (fitur 12 rule 10: the "no payment yet" notice). */
  paymentCount: number;
  createdAt: string;
  /** Send this back when saving content or settings (rule 26). */
  updatedAt: string;
  /** Who saved content or settings last (docs/features/15-konten-customer.md rule 4). */
  updatedVia: EditChannel;
  /** ONLINE: bought by the customer on the web (docs/features/16-pemesanan-online.md rule 22). */
  source: InvitationSource;
  /** The online order, if any; refunded = paid back in Midtrans (rule 16). */
  order: { code: string; status: OrderStatus; paidAt: string | null } | null;
}

/** How the invitation was ordered: through the admin, or online. */
export type InvitationSource = "ADMIN" | "ONLINE";

/** Where a change came from: the admin pages or the customer portal (fitur 15). */
export type EditChannel = "ADMIN" | "PORTAL";

/** POST /api/admin/invitations/:id/activate */
export interface InvitationActivation {
  invitation: InvitationDetail;
  publicUrl: string;
  portalUrl: string;
  pin: string;
  /** true when this activation created the portal link and PIN. */
  firstActivation: boolean;
}

/** GET /api/admin/invitations/:id/portal. Link and PIN are null until the first activation. */
export interface InvitationPortalAccess {
  previewUrl: string;
  publicUrl: string;
  portalUrl: string | null;
  pin: string | null;
}

/** GET /api/admin/invitations/check-slug */
export interface SlugAvailability {
  available: boolean;
  /** Why the slug cannot be used; only when available is false. */
  reason?: string;
}
