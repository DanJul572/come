import { useQuery } from "@tanstack/react-query";
import { categoryApi } from "../api/category.api";
import { categoryKeys } from "./keys";

/** Detail of one category. An unknown code fails with ApiError 404 (not retried, see QueryProvider). */
export function useCategory(code: string) {
  return useQuery({ queryKey: categoryKeys.detail(code), queryFn: () => categoryApi.get(code) });
}
