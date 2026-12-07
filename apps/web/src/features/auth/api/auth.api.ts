import type { AdminProfile, ChangePasswordInput, LoginInput } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/** One function per auth endpoint (docs/features/01-auth-admin.md §7). No React here. */
export const authApi = {
  login: (input: LoginInput) => apiRequest<AdminProfile>("/auth/login", { method: "POST", body: input }),
  logout: () => apiRequest<void>("/auth/logout", { method: "POST" }),
  getMe: () => apiRequest<AdminProfile>("/auth/me"),
  changePassword: (input: ChangePasswordInput) =>
    apiRequest<void>("/auth/password", { method: "PUT", body: input }),
};
