import type { GuestRsvp } from "./rsvp";

/** Response shapes of the guest endpoints (docs/features/08-tamu.md §7). */

export type GuestSource = "ADMIN" | "CUSTOMER" | "CSV_ADMIN" | "CSV_CUSTOMER";

export interface GuestItem {
  id: string;
  name: string;
  /** Normalized, e.g. "6281234567890". */
  phone: string;
  /** formatPhone(phone), e.g. "0812-3456-7890". */
  phoneDisplay: string;
  code: string;
  /** Personal link https://domain.com/<slug>?g=<code>. */
  link: string;
  /** null = not sent yet (fitur 10). */
  sentAt: string | null;
  source: GuestSource;
  /** The guest's RSVP; null = not answered yet (docs/features/09-rsvp.md rule 18). */
  rsvp: GuestRsvp | null;
  createdAt: string;
  updatedAt: string;
}

export interface GuestListPage {
  items: GuestItem[];
  /** Rows matching the filter, for paging. */
  total: number;
  page: number;
  pageSize: number;
  /** Every guest of the invitation, regardless of the filter (rule 22). */
  counts: { total: number; sent: number };
  /** Maximum guests per invitation (rule 6). */
  limit: number;
}

export interface GuestImportFailure {
  /** Row number as Excel shows it: the header is row 1 (rule 14). */
  row: number;
  name: string;
  phone: string;
  reason: string;
}

export interface GuestImportResult {
  imported: number;
  failed: GuestImportFailure[];
}

export interface GuestBulkDeleteResult {
  deleted: number;
}
