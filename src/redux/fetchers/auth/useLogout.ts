import { useCallback } from "react";
import { useAppDispatch } from "../../hooks";
import { baseApi } from "../../api/baseApi";
import { useLogoutMutation } from "./authApi";
import { logOut } from "./authSlice";

/** Ends the session on the server (revokes the refresh cookie), then clears local state and cached data. */
export function useLogout() {
  const dispatch = useAppDispatch();
  const [logout] = useLogoutMutation();
  return useCallback(async () => {
    try {
      await logout().unwrap();
    } catch {
      // Still sign out locally: the refresh token expires on its own.
    }
    dispatch(logOut());
    dispatch(baseApi.util.resetApiState());
  }, [dispatch, logout]);
}
