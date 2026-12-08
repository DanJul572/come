import { useQuery } from "@tanstack/react-query";
import { templateApi, type TemplateListFilter } from "../api/template.api";
import { templateKeys } from "./keys";

/**
 * Templates with price and status. Fitur 04 uses `{ category, active: true }` for the
 * template choice of a new invitation.
 */
export function useTemplates(filter: TemplateListFilter = {}) {
  return useQuery({ queryKey: templateKeys.list(filter), queryFn: () => templateApi.list(filter) });
}
