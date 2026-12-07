import { useQuery } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { authKeys } from "./keys";

/**
 * The logged-in admin, or an ApiError with status 401 when not logged in.
 * Every component that needs "who is logged in" reads this one cached query,
 * so /api/auth/me is not called again by each of them.
 */
export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: authApi.getMe,
    retry: false, // 401 is an answer ("not logged in"), not a failure worth retrying
    staleTime: 5 * 60_000,
  });
}
