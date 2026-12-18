import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import type { Currency, LocationInput, Order, OrderStatus, Paged } from "../../../types/api";

export interface CreateOrderInput {
  items: { variantId: string; quantity: number }[];
  currency: Currency;
  /** A saved address, or a new one (optionally saved to the address book). */
  shipping: { addressId: string } | (LocationInput & { name: string; phone: string; line1: string; line2?: string; saveAddress?: boolean });
  notes?: string;
}

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /**
     * The Idempotency-Key makes a retried or double-clicked checkout return the same order
     * instead of creating (and charging for) a second one.
     */
    placeOrder: builder.mutation<{ order: Order; checkoutUrl: string | null }, { body: CreateOrderInput; idempotencyKey: string }>({
      query: ({ body, idempotencyKey }) => ({ url: "/orders", method: "POST", body, headers: { "Idempotency-Key": idempotencyKey } }),
      transformResponse: unwrap<{ order: Order; checkoutUrl: string | null }>,
      invalidatesTags: ["Orders", "Cars"],
    }),
    getMyOrders: builder.query<Paged<Order>, { page?: number; limit?: number; status?: OrderStatus }>({
      query: ({ page = 1, limit = 10, status }) => ({ url: "/orders/my", params: { page, limit, ...(status ? { status } : {}) } }),
      transformResponse: unwrapPage<Order>,
      providesTags: ["Orders"],
    }),
    getOrder: builder.query<Order, string>({
      query: (id) => `/orders/${encodeURIComponent(id)}`,
      transformResponse: unwrap<Order>,
      providesTags: (_result, _error, id) => [{ type: "Orders", id }],
    }),
    /** Confirms the payment with Stripe if the webhook has not arrived yet. */
    getCheckoutResult: builder.query<Order, string>({
      query: (sessionId) => ({ url: "/orders/checkout-result", params: { session_id: sessionId } }),
      transformResponse: unwrap<Order>,
      providesTags: ["Orders"],
    }),
    /** Returns the existing Stripe Checkout link for an unpaid order (never a second payment). */
    payOrder: builder.mutation<{ checkoutUrl: string }, string>({
      query: (id) => ({ url: `/orders/${encodeURIComponent(id)}/pay`, method: "POST" }),
      transformResponse: unwrap<{ checkoutUrl: string }>,
      invalidatesTags: ["Orders"],
    }),
    cancelMyOrder: builder.mutation<Order, string>({
      query: (id) => ({ url: `/orders/${encodeURIComponent(id)}/cancel`, method: "POST" }),
      transformResponse: unwrap<Order>,
      invalidatesTags: ["Orders", "Cars"],
    }),
  }),
});

export const {
  usePlaceOrderMutation,
  useGetMyOrdersQuery,
  useGetOrderQuery,
  useGetCheckoutResultQuery,
  usePayOrderMutation,
  useCancelMyOrderMutation,
} = ordersApi;
