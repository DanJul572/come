import type { RsvpAttendance } from "../schemas/rsvp";

/** Response shapes of the RSVP endpoints (docs/features/09-rsvp.md §7). */

/** A registered guest's answer, as the guest list and the invitation page show it. */
export interface GuestRsvp {
  attendance: RsvpAttendance;
  pax: number;
  /** Last time the guest sent or updated it (rule 11). */
  respondedAt: string;
}

/** POST /api/public/invitations/:slug/rsvp */
export interface RsvpSubmitResult {
  attendance: RsvpAttendance;
  pax: number;
}

export interface RsvpItem {
  id: string;
  name: string;
  /** false = free link, or the guest was deleted afterwards (rule 9). */
  registered: boolean;
  /** Normalized phone of the registered guest; null when not registered. */
  phone: string | null;
  /** formatPhone(phone), e.g. "0812-3456-7890". */
  phoneDisplay: string | null;
  attendance: RsvpAttendance;
  pax: number;
  respondedAt: string;
}

export interface RsvpListPage {
  items: RsvpItem[];
  /** Rows matching the filter, for paging. */
  total: number;
  page: number;
  pageSize: number;
}

/** The recap cards: every RSVP of the invitation, never the filtered list. */
export interface RsvpSummary {
  /** Number of RSVP rows. */
  total: number;
  hadir: { responses: number; pax: number };
  ragu: { responses: number; pax: number };
  tidakHadir: { responses: number };
  /** Registered guests, and those of them without an RSVP. */
  guests: { total: number; notResponded: number };
}
