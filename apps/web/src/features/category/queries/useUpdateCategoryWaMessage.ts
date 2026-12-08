import type { UpdateCategoryWaMessageInput } from "@come/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryApi } from "../api/category.api";
import { categoryKeys } from "./keys";

export function useUpdateCategoryWaMessage(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCategoryWaMessageInput) => categoryApi.updateWaMessage(code, input),
    // The response is the updated detail: put it in the cache instead of fetching again.
    onSuccess: (detail) => queryClient.setQueryData(categoryKeys.detail(code), detail),
  });
}
