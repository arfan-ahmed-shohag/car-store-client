import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import { toSearchParams } from "../products/productApi";
import type { CheckoutSettings, Coupon, CouponType, Paged } from "../../../types/api";

/** The body the coupon form sends; the API checks every rule again. */
export interface CouponInput {
  code: string;
  description?: string;
  type: CouponType;
  percentOff?: number;
  amountOffUsd?: number;
  amountOffBdt?: number;
  maxDiscountUsd?: number | null;
  maxDiscountBdt?: number | null;
  minOrderUsd?: number | null;
  minOrderBdt?: number | null;
  productId?: string | null;
  startsAt?: string;
  endsAt: string;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  active?: boolean;
}

export type CouponFilter = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";

export const couponApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCoupons: builder.query<Paged<Coupon>, { page?: number; limit?: number; search?: string; state?: CouponFilter }>({
      query: (query) => `/admin/coupons?${toSearchParams(query).toString()}`,
      transformResponse: unwrapPage<Coupon>,
      providesTags: ["Coupons"],
    }),
    createCoupon: builder.mutation<Coupon, CouponInput>({
      query: (body) => ({ url: "/admin/coupons", method: "POST", body }),
      transformResponse: unwrap<Coupon>,
      invalidatesTags: ["Coupons"],
    }),
    updateCoupon: builder.mutation<Coupon, { id: string; body: CouponInput }>({
      query: ({ id, body }) => ({ url: `/admin/coupons/${encodeURIComponent(id)}`, method: "PUT", body }),
      transformResponse: unwrap<Coupon>,
      invalidatesTags: ["Coupons"],
    }),
    deleteCoupon: builder.mutation<null, string>({
      query: (id) => ({ url: `/admin/coupons/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Coupons"],
    }),
    getCheckoutSettings: builder.query<CheckoutSettings, void>({
      query: () => "/admin/checkout-settings",
      transformResponse: unwrap<CheckoutSettings>,
      providesTags: ["Checkout"],
    }),
    saveCheckoutSettings: builder.mutation<CheckoutSettings, CheckoutSettings>({
      query: (body) => ({ url: "/admin/checkout-settings", method: "PUT", body }),
      transformResponse: unwrap<CheckoutSettings>,
      invalidatesTags: ["Checkout"],
    }),
  }),
});

export const {
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useGetCheckoutSettingsQuery,
  useSaveCheckoutSettingsMutation,
} = couponApi;
