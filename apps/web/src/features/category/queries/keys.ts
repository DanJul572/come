/** Query keys in one place, so invalidation never misses because of a typo. */
export const categoryKeys = {
  all: ["categories"] as const,
  list: () => [...categoryKeys.all, "list"] as const,
  detail: (code: string) => [...categoryKeys.all, "detail", code] as const,
};
