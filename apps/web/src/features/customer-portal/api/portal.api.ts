import type {
  PortalContent,
  PortalInfo,
  PortalMusicOption,
  PortalSettings,
  PublishResult,
  SaveInvitationContentInput,
  UpdatePortalSettingsInput,
} from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

const base = (token: string) => `/portal/${encodeURIComponent(token)}`;

/**
 * Customer portal endpoints (docs/features/11-portal-customer.md §7 and
 * docs/features/15-konten-customer.md §7).
 */
export const portalApi = {
  info: (token: string) => apiRequest<PortalInfo>(base(token)),
  login: (token: string, pin: string) => apiRequest<void>(`${base(token)}/login`, { method: "POST", body: { pin } }),
  logout: (token: string) => apiRequest<void>(`${base(token)}/logout`, { method: "POST" }),
  content: (token: string) => apiRequest<PortalContent>(`${base(token)}/content`),
  saveContent: (token: string, input: SaveInvitationContentInput) =>
    apiRequest<PortalContent>(`${base(token)}/content`, {
      method: "PUT",
      body: input,
    }),
  settings: (token: string) => apiRequest<PortalSettings>(`${base(token)}/settings`),
  saveSettings: (token: string, input: UpdatePortalSettingsInput) =>
    apiRequest<PortalSettings>(`${base(token)}/settings`, {
      method: "PUT",
      body: input,
    }),
  music: (token: string) => apiRequest<PortalMusicOption[]>(`${base(token)}/music`),
  /** docs/features/16-pemesanan-online.md rule 18. */
  publish: (token: string) => apiRequest<PublishResult>(`${base(token)}/publish`, { method: "POST" }),
};
