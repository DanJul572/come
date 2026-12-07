import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { authKeys } from "./keys";

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    // The login response already contains the admin: put it in the cache so the
    // dashboard shows the name immediately, without an extra /me request.
    onSuccess: (admin) => queryClient.setQueryData(authKeys.me, admin),
  });
}
