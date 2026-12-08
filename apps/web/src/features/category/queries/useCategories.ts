import { useQuery } from "@tanstack/react-query";
import { categoryApi } from "../api/category.api";
import { categoryKeys } from "./keys";

export function useCategories() {
  return useQuery({ queryKey: categoryKeys.list(), queryFn: categoryApi.list });
}
