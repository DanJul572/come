/** Query keys in one place, so invalidation never misses because of a typo. */
export const authKeys = {
  me: ["auth", "me"] as const,
};
