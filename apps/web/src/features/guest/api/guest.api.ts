import type {
  BulkDeleteGuestsInput,
  GuestBulkDeleteResult,
  GuestImportResult,
  GuestInput,
  GuestItem,
  GuestListPage,
  GuestRsvpFilter,
  GuestSentFilter,
} from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/**
 * Who uses the guest list: the admin dashboard, or the customer portal (fitur 11). Both
 * have the same endpoints under a different prefix (docs/features/08-tamu.md §7).
 */
export type GuestScope = { kind: "admin"; invitationId: string } | { kind: "portal"; token: string };

export interface GuestListParams {
  q?: string;
  sent?: GuestSentFilter;
  rsvp?: GuestRsvpFilter;
  page: number;
  pageSize: number;
}

export function guestBasePath(scope: GuestScope): string {
  return scope.kind === "admin"
    ? `/admin/invitations/${encodeURIComponent(scope.invitationId)}/guests`
    : `/portal/${encodeURIComponent(scope.token)}/guests`;
}

function listQuery({ q, sent, rsvp, page, pageSize }: GuestListParams): string {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q) params.set("q", q);
  if (sent && sent !== "all") params.set("sent", sent);
  if (rsvp && rsvp !== "all") params.set("rsvp", rsvp);
  return `?${params}`;
}

/** One function per guest endpoint. No React here. */
export const guestApi = {
  list: (scope: GuestScope, params: GuestListParams) =>
    apiRequest<GuestListPage>(`${guestBasePath(scope)}${listQuery(params)}`),
  create: (scope: GuestScope, input: GuestInput) =>
    apiRequest<GuestItem>(guestBasePath(scope), { method: "POST", body: input }),
  update: (scope: GuestScope, id: string, input: GuestInput) =>
    apiRequest<GuestItem>(`${guestBasePath(scope)}/${encodeURIComponent(id)}`, { method: "PUT", body: input }),
  remove: (scope: GuestScope, id: string) =>
    apiRequest<void>(`${guestBasePath(scope)}/${encodeURIComponent(id)}`, { method: "DELETE" }),
  bulkDelete: (scope: GuestScope, input: BulkDeleteGuestsInput) =>
    apiRequest<GuestBulkDeleteResult>(`${guestBasePath(scope)}/bulk-delete`, { method: "POST", body: input }),
  importCsv: (scope: GuestScope, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return apiRequest<GuestImportResult>(`${guestBasePath(scope)}/import`, { method: "POST", body });
  },
  /** For a plain download link (the browser sends the session cookie). */
  templateUrl: (scope: GuestScope) => `/api${guestBasePath(scope)}/import-template.csv`,
  /** "Sudah dikirim" on (POST, also when sending again) or off (DELETE): docs/features/10-whatsapp.md §7. */
  setSent: (scope: GuestScope, id: string, sent: boolean) =>
    apiRequest<GuestItem>(`${guestBasePath(scope)}/${encodeURIComponent(id)}/sent`, {
      method: sent ? "POST" : "DELETE",
    }),
};
