/** Query keys in one place, so invalidation never misses because of a typo. */
export const paymentKeys = {
  all: ["payments"] as const,
  list: (invitationId: string) => [...paymentKeys.all, "list", invitationId] as const,
};
