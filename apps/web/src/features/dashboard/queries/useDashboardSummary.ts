import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api/dashboard.api";
import { dashboardKeys } from "./keys";

/**
 * Rule 2: fetched every time the Ringkasan page is opened (staleTime 0 refetches on
 * mount), not when the window regains focus and without polling. While it refetches,
 * the cached numbers stay on screen.
 */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: dashboardApi.summary,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}
