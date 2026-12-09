import type { CreateMusicInput, MusicItem, UpdateMusicInput } from "@come/shared";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { musicApi } from "../api/music.api";
import { musicKeys } from "./keys";

/** Every list may change (sorting by title, the active filter), so refetch them all. */
function refreshLists(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: musicKeys.lists() });
}

export function useCreateMusic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMusicInput) => musicApi.create(input),
    onSuccess: () => refreshLists(queryClient),
  });
}

export function useUpdateMusic(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMusicInput) => musicApi.update(id, input),
    onSuccess: (updated) => {
      // Show the new values at once in every cached list, then refetch in the background.
      queryClient.setQueriesData<MusicItem[]>({ queryKey: musicKeys.lists() }, (rows) =>
        rows?.map((row) => (row.id === updated.id ? updated : row)),
      );
      refreshLists(queryClient);
    },
  });
}

export function useDeleteMusic(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => musicApi.remove(id),
    onSuccess: () => {
      queryClient.setQueriesData<MusicItem[]>({ queryKey: musicKeys.lists() }, (rows) =>
        rows?.filter((row) => row.id !== id),
      );
      refreshLists(queryClient);
    },
  });
}
