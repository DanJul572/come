import type { TemplateSummary, UpdateTemplateInput } from "@come/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { templateApi } from "../api/template.api";
import { templateKeys } from "./keys";

export function useUpdateTemplate(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTemplateInput) => templateApi.update(slug, input),
    onSuccess: (updated) => {
      // Show the new values at once in every cached list …
      queryClient.setQueriesData<TemplateSummary[]>({ queryKey: templateKeys.lists() }, (rows) =>
        rows?.map((row) => (row.slug === updated.slug ? updated : row)),
      );
      // … then refetch in the background: a filtered list (e.g. active only) may gain or lose the row.
      void queryClient.invalidateQueries({ queryKey: templateKeys.lists() });
    },
  });
}
