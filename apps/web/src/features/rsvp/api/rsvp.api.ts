import type {
  RsvpAttendanceFilter,
  RsvpListPage,
  RsvpRegisteredFilter,
  RsvpSummary,
} from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/**
 * Who looks at the RSVPs: the admin dashboard, or the customer portal (fitur 11). Both
 * have the same endpoints under a different prefix (docs/features/09-rsvp.md §7).
 */
export type RsvpScope = { kind: "admin"; invitationId: string } | { kind: "portal"; token: string };

export interface RsvpListParams {
  q?: string;
  attendance?: RsvpAttendanceFilter;
  registered?: RsvpRegisteredFilter;
  page: number;
  pageSize: number;
}

export function rsvpBasePath(scope: RsvpScope): string {
  return scope.kind === "admin"
    ? `/admin/invitations/${encodeURIComponent(scope.invitationId)}/rsvps`
    : `/portal/${encodeURIComponent(scope.token)}/rsvps`;
}

function listQuery({ q, attendance, registered, page, pageSize }: RsvpListParams): string {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q) params.set("q", q);
  if (attendance && attendance !== "all") params.set("attendance", attendance);
  if (registered && registered !== "all") params.set("registered", registered);
  return `?${params}`;
}

/** One function per RSVP endpoint. No React here. */
export const rsvpApi = {
  list: (scope: RsvpScope, params: RsvpListParams) => apiRequest<RsvpListPage>(`${rsvpBasePath(scope)}${listQuery(params)}`),
  summary: (scope: RsvpScope) => apiRequest<RsvpSummary>(`${rsvpBasePath(scope)}/summary`),
  remove: (scope: RsvpScope, id: string) =>
    apiRequest<void>(`${rsvpBasePath(scope)}/${encodeURIComponent(id)}`, { method: "DELETE" }),
  /** For a plain download link (the browser sends the session cookie). */
  exportUrl: (scope: RsvpScope) => `/api${rsvpBasePath(scope)}/export.csv`,
};
