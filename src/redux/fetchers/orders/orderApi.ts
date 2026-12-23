import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import type { CheckoutOptions, Currency, LocationInput, Order, OrderQuote, OrderStatus, Paged, PaymentMethod, TrackedOrder } from "../../../types/api";

/** What the server prices: the client never sends an amount. */
export interface QuoteInput {
  items: { variantId: string; quantity: number }[];
  currency: Currency;
  couponCode?: string;
  paymentMethod?: PaymentMethod;
}

export interface CreateOrderInput extends QuoteInput {
  /** A saved address, or a new one (optionally saved to the address book). */
  shipping: { addressId: string } | (LocationInput & { name: string; phone: string; line1: string; line2?: string; saveAddress?: boolean });
  notes?: string;
}

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Delivery fee and payment methods offered at checkout. */
    getCheckoutOptions: builder.query<CheckoutOptions, void>({
      query: () => "/checkout/options",
      transformResponse: unwrap<CheckoutOptions>,
      providesTags: ["Checkout"],
    }),
    /** The checkout summary (subtotal, coupon, delivery, total), priced exactly as the order will be. */
    quoteOrder: builder.mutation<OrderQuote, QuoteInput>({
      query: (body) => ({ url: "/orders/quote", method: "POST", body }),
      transformResponse: unwrap<OrderQuote>,
    }),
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
    /**
     * The order's PDF invoice, as an object URL (a string keeps the store serializable; the
     * caller revokes it). Admins use the admin route, which works for any order.
     */
    downloadInvoice: builder.mutation<string, { id: string; admin?: boolean }>({
      query: ({ id, admin }) => ({
        url: `${admin ? "/admin" : ""}/orders/${encodeURIComponent(id)}/invoice`,
        // A PDF on success; errors still come back as JSON with a message.
        responseHandler: async (response) => (response.ok ? URL.createObjectURL(await response.blob()) : response.json()),
        cache: "no-store",
      }),
    }),
    /** Public: an order number or phone number, plus the account email. Newest first, at most 10. */
    trackOrder: builder.mutation<TrackedOrder[], { query: string; email: string }>({
      query: (body) => ({ url: "/orders/track", method: "POST", body }),
      transformResponse: unwrap<TrackedOrder[]>,
    }),
    cancelMyOrder: builder.mutation<Order, string>({
      query: (id) => ({ url: `/orders/${encodeURIComponent(id)}/cancel`, method: "POST" }),
      transformResponse: unwrap<Order>,
      invalidatesTags: ["Orders", "Cars"],
    }),
  }),
});

export const {
  useGetCheckoutOptionsQuery,
  useQuoteOrderMutation,
  usePlaceOrderMutation,
  useGetMyOrdersQuery,
  useGetOrderQuery,
  useGetCheckoutResultQuery,
  usePayOrderMutation,
  useCancelMyOrderMutation,
  useTrackOrderMutation,
  useDownloadInvoiceMutation,
} = ordersApi;
