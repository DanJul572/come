import type { PortalInfo } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

const base = (token: string) => `/portal/${encodeURIComponent(token)}`;

/** Customer portal endpoints (docs/features/11-portal-customer.md §7). */
export const portalApi = {
  info: (token: string) => apiRequest<PortalInfo>(base(token)),
  login: (token: string, pin: string) => apiRequest<void>(`${base(token)}/login`, { method: "POST", body: { pin } }),
  logout: (token: string) => apiRequest<void>(`${base(token)}/logout`, { method: "POST" }),
};
