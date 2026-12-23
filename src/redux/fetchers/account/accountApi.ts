import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import type { Money, OrderStatus, Paged, PendingReview, Review } from "../../../types/api";

export interface CustomerDashboard {
  orders: number;
  status: Partial<Record<OrderStatus, number>>;
  spent: Money;
  reviews: number;
}

/** Endpoints for the signed-in customer's own account. */
export const accountApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyDashboard: builder.query<CustomerDashboard, void>({
      query: () => "/users/me/dashboard",
      transformResponse: unwrap<CustomerDashboard>,
      providesTags: ["Orders", "Reviews"],
    }),
    /** Delivered cars still waiting for this customer's review. */
    getPendingReviews: builder.query<PendingReview[], void>({
      query: () => "/reviews/pending",
      transformResponse: unwrap<PendingReview[]>,
      providesTags: ["Orders", "Reviews"],
    }),
    getMyReviews: builder.query<Paged<Review>, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 10 }) => ({ url: "/reviews/my", params: { page, limit } }),
      transformResponse: unwrapPage<Review>,
      providesTags: ["Reviews"],
    }),
    updateMyReview: builder.mutation<Review, { id: string; rating?: number; comment?: string }>({
      query: ({ id, ...body }) => ({ url: `/reviews/${encodeURIComponent(id)}`, method: "PATCH", body }),
      transformResponse: unwrap<Review>,
      invalidatesTags: ["Reviews", "Cars"],
    }),
    deleteMyReview: builder.mutation<null, string>({
      query: (id) => ({ url: `/reviews/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Reviews", "Cars"],
    }),
  }),
});

export const { useGetMyDashboardQuery, useGetPendingReviewsQuery, useGetMyReviewsQuery, useUpdateMyReviewMutation, useDeleteMyReviewMutation } = accountApi;
