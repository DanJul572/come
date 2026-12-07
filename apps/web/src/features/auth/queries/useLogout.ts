import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    // Clear ALL cached data (not only "me"): the next person using this browser
    // must not see the previous admin's data while pages reload.
    onSettled: () => queryClient.clear(),
  });
}
