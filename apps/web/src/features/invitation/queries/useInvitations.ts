import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { invitationApi, type InvitationListFilter } from "../api/invitation.api";
import { invitationKeys } from "./keys";

/** One page of the invitation list. The previous page stays visible while the next one loads. */
export function useInvitations(filter: InvitationListFilter) {
  return useQuery({
    queryKey: invitationKeys.list(filter),
    queryFn: () => invitationApi.list(filter),
    placeholderData: keepPreviousData,
  });
}
