import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useAppDispatch } from "../../hooks";
import { baseApi } from "../../api/baseApi";
import { useLogoutMutation } from "./authApi";
import { logOut } from "./authSlice";

const LOGOUT_TOAST = "logout";

/**
 * Ends the session on the server (revokes the refresh cookie), then clears local state and cached data.
 * `loggingOut` is true while the request runs, so the button can show progress and ignore repeat clicks.
 */
export function useLogout() {
  const dispatch = useAppDispatch();
  const [logoutRequest] = useLogoutMutation();
  const [loggingOut, setLoggingOut] = useState(false);
  const running = useRef(false);

  const logout = useCallback(async () => {
    if (running.current) return false;
    running.current = true;
    setLoggingOut(true);
    toast.loading("Signing you out\u2026", { id: LOGOUT_TOAST });
    try {
      await logoutRequest().unwrap();
    } catch {
      // Still sign out locally: the refresh token expires on its own.
    }
    dispatch(logOut());
    dispatch(baseApi.util.resetApiState());
    toast.success("You've been logged out", { id: LOGOUT_TOAST, description: "See you again soon." });
    running.current = false;
    setLoggingOut(false);
    return true;
  }, [dispatch, logoutRequest]);

  return { logout, loggingOut };
}
