import type { MusicListFilter } from "../api/music.api";

/** Query keys in one place, so invalidation never misses because of a typo. */
export const musicKeys = {
  all: ["music"] as const,
  lists: () => [...musicKeys.all, "list"] as const,
  list: (filter: MusicListFilter = {}) => [...musicKeys.lists(), filter] as const,
};
