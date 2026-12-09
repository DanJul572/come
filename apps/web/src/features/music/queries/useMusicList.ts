import { useQuery } from "@tanstack/react-query";
import { musicApi, type MusicListFilter } from "../api/music.api";
import { musicKeys } from "./keys";

/** The music collection, sorted by title. The settings tab of an invitation uses the full list (rule 11). */
export function useMusicList(filter: MusicListFilter = {}) {
  return useQuery({ queryKey: musicKeys.list(filter), queryFn: () => musicApi.list(filter) });
}
