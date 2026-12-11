import type {
  CreateInvitationInput,
  EffectiveStatus,
  InvitationActivation,
  InvitationDetail,
  InvitationListPage,
  InvitationPortalAccess,
  PortalPinResult,
  SaveInvitationContentInput,
  InvitationSource,
  SlugAvailability,
  UpdateDemoMusicInput,
  UpdateInvitationSettingsInput,
} from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

export interface InvitationListFilter {
  status?: EffectiveStatus | undefined;
  category?: string | undefined;
  /** Fitur 16 rule 22. */
  source?: InvitationSource | undefined;
  q?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

const byId = (id: string) => `/admin/invitations/${encodeURIComponent(id)}`;

/** One function per invitation endpoint (docs/features/04-undangan.md §7). No React here. */
export const invitationApi = {
  list: (filter: InvitationListFilter = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const query = params.size > 0 ? `?${params}` : "";
    return apiRequest<InvitationListPage>(`/admin/invitations${query}`);
  },
  get: (id: string) => apiRequest<InvitationDetail>(byId(id)),
  create: (input: CreateInvitationInput) =>
    apiRequest<InvitationDetail>("/admin/invitations", { method: "POST", body: input }),
  /** Also used for demo invitations (rule 24). */
  saveContent: (id: string, input: SaveInvitationContentInput) =>
    apiRequest<InvitationDetail>(`${byId(id)}/content`, { method: "PUT", body: input }),
  saveSettings: (id: string, input: UpdateInvitationSettingsInput) =>
    apiRequest<InvitationDetail>(`${byId(id)}/settings`, { method: "PUT", body: input }),
  activate: (id: string) => apiRequest<InvitationActivation>(`${byId(id)}/activate`, { method: "POST" }),
  deactivate: (id: string) => apiRequest<InvitationDetail>(`${byId(id)}/deactivate`, { method: "POST" }),
  remove: (id: string, confirmSlug: string) =>
    apiRequest<void>(byId(id), { method: "DELETE", body: { confirmSlug } }),
  demo: (categoryCode: string) =>
    apiRequest<InvitationDetail>(`/admin/categories/${encodeURIComponent(categoryCode)}/demo`),
  /** Music of the demo invitation (fitur 07 §6): the demo has no settings tab. */
  saveDemoMusic: (categoryCode: string, input: UpdateDemoMusicInput) =>
    apiRequest<InvitationDetail>(`/admin/categories/${encodeURIComponent(categoryCode)}/demo/music`, {
      method: "PUT",
      body: input,
    }),
  portalAccess: (id: string) => apiRequest<InvitationPortalAccess>(`${byId(id)}/portal`),
  regeneratePin: (id: string) => apiRequest<PortalPinResult>(`${byId(id)}/portal/regenerate-pin`, { method: "POST" }),
  checkSlug: (slug: string, invitationId?: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ slug });
    if (invitationId) params.set("invitationId", invitationId);
    return apiRequest<SlugAvailability>(`/admin/invitations/check-slug?${params}`, { signal });
  },
};
