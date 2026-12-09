import type { BulkDeleteGuestsInput, GuestInput } from "@come/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { guestApi, type GuestScope } from "../api/guest.api";
import { guestKeys } from "./keys";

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
