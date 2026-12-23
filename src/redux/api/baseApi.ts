import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import { logOut, setCredentials } from "../fetchers/auth/authSlice";
import type { ApiEnvelope, AuthPayload } from "../../types/api";

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:5000/api/v1";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  // Sends the httpOnly refresh cookie on /auth/* requests.
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/**
 * Only one refresh may be in flight. The API rotates the refresh token on every use and
 * treats reuse of an old one as theft (it revokes the session), so parallel 401s must
 * share a single refresh request instead of each sending their own.
 */
type RefreshResult =
  | { status: "ok"; session: AuthPayload }
  /** The API refused the refresh token: the session is over. */
  | { status: "expired" }
  /** No answer, or a server error (a cold start, a deploy, a dropped connection). The session may still be valid. */
  | { status: "unavailable" };

let refreshing: Promise<RefreshResult> | null = null;

async function refreshSession(): Promise<RefreshResult> {
  refreshing ??= fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
    .then(async (res): Promise<RefreshResult> => {
      if (res.ok) return { status: "ok", session: ((await res.json()) as ApiEnvelope<AuthPayload>).data };
      return res.status === 401 || res.status === 403 ? { status: "expired" } : { status: "unavailable" };
    })
    .catch((): RefreshResult => ({ status: "unavailable" }))
    .finally(() => {
      setTimeout(() => { refreshing = null; }, 0);
    });
  return refreshing;
}

const baseQueryWithRefresh: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === "string" ? args : args.url;
  const isAuthCall = url.startsWith("/auth/login") || url.startsWith("/auth/register") || url.startsWith("/auth/refresh");

  if (result.error?.status === 401 && !isAuthCall && (api.getState() as RootState).auth.token) {
    const refresh = await refreshSession();
    if (refresh.status === "ok") {
      api.dispatch(setCredentials(refresh.session));
      result = await rawBaseQuery(args, api, extraOptions);
    } else if (refresh.status === "expired") {
      api.dispatch(logOut());
    }
    // "unavailable": keep the user signed in. This request fails, and the next one tries to refresh again.
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: baseQueryWithRefresh,
  tagTypes: ["User", "Cars", "Orders", "Revenue", "Reviews", "Options", "Content", "Customers", "Dashboard", "Addresses", "Wishlist", "Coupons", "Checkout"],
  endpoints: () => ({}),
});

/** Unwraps `{ success, message, data }` for queries that only need `data`. */
export const unwrap = <T,>(response: ApiEnvelope<T>) => response.data;
/** Keeps `data` and `meta` for paginated lists. */
export const unwrapPage = <T,>(response: ApiEnvelope<T[]>) => ({ items: response.data, meta: response.meta! });

export function apiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const { status, data } = (error as { status?: unknown; data?: { message?: unknown } } | undefined) ?? {};
  if (typeof data?.message === "string" && data.message) return data.message;
  // The request never got an answer: the API is down or the connection dropped.
  if (status === "FETCH_ERROR" || status === "TIMEOUT_ERROR") return "We couldn't reach the server. Please check your connection and try again.";
  return fallback;
}
