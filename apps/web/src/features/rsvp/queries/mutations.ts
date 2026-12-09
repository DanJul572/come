import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rsvpApi, type RsvpScope } from "../api/rsvp.api";
import { rsvpKeys } from "./keys";

/** Admin only (docs/features/09-rsvp.md rule 12). Lists and the recap all change: refetch them. */
export function useDeleteRsvp(scope: RsvpScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => rsvpApi.remove(scope, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rsvpKeys.scope(scope) }),
  });
}
