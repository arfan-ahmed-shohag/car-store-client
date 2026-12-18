import { baseApi, unwrap } from "../../api/baseApi";
import type { ProductCard, WishlistCar } from "../../../types/api";

/**
 * A signed-in customer's wishlist. Saving and removing update the cached list straight away
 * (and roll back if the request fails), so the heart responds instantly. Afterwards the list is
 * reloaded, so a reload that was already running (say, after a sign-in merge) can't bring back
 * a stale copy.
 */
export const wishlistApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWishlist: builder.query<WishlistCar[], void>({
      query: () => "/users/me/wishlist",
      transformResponse: unwrap<WishlistCar[]>,
      providesTags: ["Wishlist"],
    }),
    saveToWishlist: builder.mutation<{ productId: string; saved: boolean }, ProductCard>({
      query: (car) => ({ url: `/users/me/wishlist/${encodeURIComponent(car.id)}`, method: "PUT" }),
      transformResponse: unwrap<{ productId: string; saved: boolean }>,
      invalidatesTags: ["Wishlist"],
      async onQueryStarted(car, { dispatch, queryFulfilled }) {
        const patch = dispatch(wishlistApi.util.updateQueryData("getWishlist", undefined, (list) => {
          if (!list.some((item) => item.id === car.id)) list.unshift({ ...car, savedAt: new Date().toISOString() });
        }));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
    }),
    removeFromWishlist: builder.mutation<{ productId: string; saved: boolean }, string>({
      query: (productId) => ({ url: `/users/me/wishlist/${encodeURIComponent(productId)}`, method: "DELETE" }),
      transformResponse: unwrap<{ productId: string; saved: boolean }>,
      invalidatesTags: ["Wishlist"],
      async onQueryStarted(productId, { dispatch, queryFulfilled }) {
        const patch = dispatch(wishlistApi.util.updateQueryData("getWishlist", undefined, (list) => list.filter((item) => item.id !== productId)));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
    }),
    /** Moves the cars a visitor saved before signing in into their account. */
    mergeWishlist: builder.mutation<WishlistCar[], string[]>({
      query: (productIds) => ({ url: "/users/me/wishlist/merge", method: "POST", body: { productIds } }),
      transformResponse: unwrap<WishlistCar[]>,
      invalidatesTags: ["Wishlist"],
    }),
  }),
});

export const { useGetWishlistQuery, useSaveToWishlistMutation, useRemoveFromWishlistMutation, useMergeWishlistMutation } = wishlistApi;
