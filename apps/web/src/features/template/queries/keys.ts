import type { TemplateListFilter } from "../api/template.api";

/** Query keys in one place, so invalidation never misses because of a typo. */
export const templateKeys = {
  all: ["templates"] as const,
  lists: () => [...templateKeys.all, "list"] as const,
  list: (filter: TemplateListFilter = {}) => [...templateKeys.lists(), filter] as const,
};
