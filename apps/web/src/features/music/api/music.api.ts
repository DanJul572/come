import type { CreateMusicInput, MusicItem, UpdateMusicInput } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

export interface MusicListFilter {
  active?: boolean;
}

/** One function per music endpoint (docs/features/06-musik.md §7). No React here. */
export const musicApi = {
  list: (filter: MusicListFilter = {}) => {
    const query = filter.active === undefined ? "" : `?active=${filter.active}`;
    return apiRequest<MusicItem[]>(`/admin/music${query}`);
  },
  create: (input: CreateMusicInput) => apiRequest<MusicItem>("/admin/music", { method: "POST", body: input }),
  update: (id: string, input: UpdateMusicInput) =>
    apiRequest<MusicItem>(`/admin/music/${encodeURIComponent(id)}`, { method: "PUT", body: input }),
  remove: (id: string) => apiRequest<void>(`/admin/music/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
