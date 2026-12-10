import type { BulkDeleteGuestsInput, GuestInput, GuestItem, GuestListPage } from "@come/shared";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { guestApi, type GuestScope } from "../api/guest.api";
import { guestKeys } from "./keys";

type CachedList = GuestListPage | InfiniteData<GuestListPage> | undefined;

/** The row in place and the "sudah dikirim" count; the order and the filter are left alone. */
function patchPage(page: GuestListPage, guest: GuestItem, sentDelta: number): GuestListPage {
  return {
    ...page,
    items: page.items.map((item) => (item.id === guest.id ? guest : item)),
    counts: { ...page.counts, sent: Math.max(0, page.counts.sent + sentDelta) },
  };
}

/**
 * Kirim / Tandai sudah-belum dikirim (docs/features/10-whatsapp.md rule 19): every cached
 * list of the invitation gets the new row WITHOUT fetching again, so the rows do not move
 * while the customer works down the list. GuestManager refetches when the filter, search
 * or page changes.
 */
export function useSetGuestSent(scope: GuestScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ guest, sent }: { guest: GuestItem; sent: boolean }) => guestApi.setSent(scope, guest.id, sent),
    onSuccess: (updated, { guest }) => {
      const sentDelta = (updated.sentAt ? 1 : 0) - (guest.sentAt ? 1 : 0);
      queryClient.setQueriesData<CachedList>({ queryKey: guestKeys.scope(scope) }, (data) => {
        if (!data) return data;
        if ("pages" in data) return { ...data, pages: data.pages.map((page) => patchPage(page, updated, sentDelta)) };
        return patchPage(data, updated, sentDelta);
      });
    },
  });
}

/** Order, counts and paging can all change after a write: refetch every list of the invitation. */
function useRefreshGuests(scope: GuestScope) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: guestKeys.scope(scope) });
}

export function useCreateGuest(scope: GuestScope) {
  const refresh = useRefreshGuests(scope);
  return useMutation({ mutationFn: (input: GuestInput) => guestApi.create(scope, input), onSuccess: refresh });
}

export function useUpdateGuest(scope: GuestScope, id: string) {
  const refresh = useRefreshGuests(scope);
  return useMutation({ mutationFn: (input: GuestInput) => guestApi.update(scope, id, input), onSuccess: refresh });
}

/** One guest (DELETE /:id) or several (bulk-delete). */
export function useDeleteGuests(scope: GuestScope) {
  const refresh = useRefreshGuests(scope);
  return useMutation({
    mutationFn: async (input: BulkDeleteGuestsInput) => {
      if (input.ids.length === 1) {
        await guestApi.remove(scope, input.ids[0]!);
        return { deleted: 1 };
      }
      return guestApi.bulkDelete(scope, input);
    },
    onSuccess: refresh,
  });
}

export function useImportGuests(scope: GuestScope) {
  const refresh = useRefreshGuests(scope);
  return useMutation({ mutationFn: (file: File) => guestApi.importCsv(scope, file), onSuccess: refresh });
}
