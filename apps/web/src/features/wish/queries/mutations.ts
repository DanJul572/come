import { useMutation, useQueryClient } from "@tanstack/react-query";
import { wishApi, type WishScope } from "../api/wish.api";
import { wishKeys } from "./keys";

/** Hide or show again (rule 23). The lists, the filter "Tersembunyi" and the summary all change: refetch them. */
export function useUpdateWish(scope: WishScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isHidden }: { id: string; isHidden: boolean }) => wishApi.setHidden(scope, id, isHidden),
    onSettled: () => queryClient.invalidateQueries({ queryKey: wishKeys.scope(scope) }),
  });
}

/** Permanent (rule 23): the dialog asks first. */
export function useDeleteWish(scope: WishScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => wishApi.remove(scope, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: wishKeys.scope(scope) }),
  });
}
