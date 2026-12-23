import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import { toSearchParams } from "../products/productApi";
import type {
  AdminCustomer, AdminProduct, CustomerLocation, AdminProductRow, AuthUser, CatalogOption, DashboardOverview, ExchangeRate, OptionGroupKey,
  Order, OrderStatus, Paged, PaymentMethod, PaymentStatus, UploadSignature,
} from "../../../types/api";

export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type UploadFolder = "products" | "brands" | "content" | "avatars";

export interface ProductInput {
  name: string;
  model: string;
  sku?: string;
  status?: ProductStatus;
  brandId: string;
  categoryId: string;
  bodyTypeId?: string | null;
  fuelTypeId?: string | null;
  transmissionId?: string | null;
  conditionId?: string | null;
  warrantyId?: string | null;
  availabilityId?: string | null;
  featureIds?: string[];
  year: number;
  mileage?: number;
  engineSize?: string;
  shortDescription?: string;
  description?: string;
  tags?: string[];
  priceUsd: number;
  compareAtPriceUsd?: number | null;
  priceBdt: number;
  compareAtPriceBdt?: number | null;
  isFeatured?: boolean;
  showInExplore?: boolean;
  variants: {
    id?: string;
    colorId: string;
    name?: string;
    sku?: string;
    stock: number;
    isDefault?: boolean;
    active?: boolean;
    images: { url: string; publicId?: string; alt?: string }[];
  }[];
}

export interface OptionInput {
  name?: string;
  active?: boolean;
  color?: string;
  logoUrl?: string;
  logoScale?: number;
  sortOrder?: number;
}

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminDashboard: builder.query<DashboardOverview, DashboardOverview["period"]>({
      query: (period) => ({ url: "/admin/dashboard", params: { period } }),
      transformResponse: unwrap<DashboardOverview>,
      providesTags: ["Dashboard", "Orders", "Cars"],
    }),
    getExchangeRate: builder.query<ExchangeRate, void>({
      query: () => "/admin/exchange-rate",
      transformResponse: unwrap<ExchangeRate>,
      // The server caches the rate for hours, so there is no need to ask again on every visit.
      keepUnusedDataFor: 3600,
    }),

    // Products
    getAdminProducts: builder.query<Paged<AdminProductRow>, { page?: number; limit?: number; search?: string; brandId?: string; status?: ProductStatus; stock?: "low" | "out" }>({
      query: (query) => `/admin/products?${toSearchParams(query).toString()}`,
      transformResponse: unwrapPage<AdminProductRow>,
      providesTags: ["Cars"],
    }),
    getAdminProductSummary: builder.query<{ total: number; published: number; drafts: number; lowStock: number; outOfStock: number; units: number }, void>({
      query: () => "/admin/products/summary",
      transformResponse: unwrap<{ total: number; published: number; drafts: number; lowStock: number; outOfStock: number; units: number }>,
      providesTags: ["Cars"],
    }),
    getAdminProduct: builder.query<AdminProduct, string>({
      query: (id) => `/admin/products/${encodeURIComponent(id)}`,
      transformResponse: unwrap<AdminProduct>,
      providesTags: (_result, _error, id) => [{ type: "Cars", id }],
    }),
    createProduct: builder.mutation<AdminProduct, ProductInput>({
      query: (body) => ({ url: "/admin/products", method: "POST", body }),
      transformResponse: unwrap<AdminProduct>,
      invalidatesTags: ["Cars", "Content", "Options", "Dashboard"],
    }),
    updateProduct: builder.mutation<AdminProduct, { id: string; body: ProductInput }>({
      query: ({ id, body }) => ({ url: `/admin/products/${encodeURIComponent(id)}`, method: "PUT", body }),
      transformResponse: unwrap<AdminProduct>,
      invalidatesTags: ["Cars", "Content", "Options", "Dashboard"],
    }),
    setProductStatus: builder.mutation<unknown, { id: string; status: ProductStatus }>({
      query: ({ id, status }) => ({ url: `/admin/products/${encodeURIComponent(id)}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Cars", "Content", "Dashboard"],
    }),
    updateVariantStock: builder.mutation<unknown, { variantId: string; stock: number }>({
      query: ({ variantId, stock }) => ({ url: `/admin/products/variants/${encodeURIComponent(variantId)}/stock`, method: "PATCH", body: { stock } }),
      invalidatesTags: ["Cars", "Dashboard"],
    }),
    deleteProduct: builder.mutation<{ archived: boolean }, string>({
      query: (id) => ({ url: `/admin/products/${encodeURIComponent(id)}`, method: "DELETE" }),
      transformResponse: unwrap<{ archived: boolean }>,
      invalidatesTags: ["Cars", "Content", "Options", "Dashboard"],
    }),

    // Catalog options
    getAdminOptions: builder.query<{ group: OptionGroupKey; totals: Record<OptionGroupKey, number>; items: CatalogOption[] }, OptionGroupKey>({
      query: (group) => ({ url: "/admin/catalog/options", params: { group } }),
      transformResponse: unwrap<{ group: OptionGroupKey; totals: Record<OptionGroupKey, number>; items: CatalogOption[] }>,
      providesTags: ["Options"],
    }),
    createOption: builder.mutation<CatalogOption, OptionInput & { group: OptionGroupKey; name: string }>({
      query: (body) => ({ url: "/admin/catalog/options", method: "POST", body }),
      transformResponse: unwrap<CatalogOption>,
      invalidatesTags: ["Options", "Content"],
    }),
    updateOption: builder.mutation<CatalogOption, { id: string; body: OptionInput }>({
      query: ({ id, body }) => ({ url: `/admin/catalog/options/${encodeURIComponent(id)}`, method: "PATCH", body }),
      transformResponse: unwrap<CatalogOption>,
      invalidatesTags: ["Options", "Content", "Cars"],
    }),
    deleteOption: builder.mutation<null, string>({
      query: (id) => ({ url: `/admin/catalog/options/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Options", "Content"],
    }),

    // Orders
    getAdminOrders: builder.query<Paged<Order>, { page?: number; limit?: number; status?: OrderStatus; paymentStatus?: PaymentStatus; paymentMethod?: PaymentMethod; search?: string; country?: string; region?: string }>({
      query: (query) => `/admin/orders?${toSearchParams(query).toString()}`,
      transformResponse: unwrapPage<Order>,
      providesTags: ["Orders"],
    }),
    getAdminOrderSummary: builder.query<{ total: number; status: Record<OrderStatus, number>; payment: Record<PaymentStatus, number> }, void>({
      query: () => "/admin/orders/summary",
      transformResponse: unwrap<{ total: number; status: Record<OrderStatus, number>; payment: Record<PaymentStatus, number> }>,
      providesTags: ["Orders"],
    }),
    updateAdminOrderStatus: builder.mutation<Order, { id: string; status: "PROCESSING" | "SHIPPED" | "DELIVERED" }>({
      query: ({ id, status }) => ({ url: `/admin/orders/${encodeURIComponent(id)}/status`, method: "PATCH", body: { status } }),
      transformResponse: unwrap<Order>,
      invalidatesTags: ["Orders", "Dashboard"],
    }),
    /** Unpaid orders are cancelled; paid orders are refunded through Stripe. */
    adminCancelOrder: builder.mutation<Order, string>({
      query: (id) => ({ url: `/admin/orders/${encodeURIComponent(id)}/cancel`, method: "POST" }),
      transformResponse: unwrap<Order>,
      invalidatesTags: ["Orders", "Cars", "Dashboard"],
    }),

    // Customers and admins
    getAdminUsers: builder.query<Paged<AdminCustomer>, { page?: number; limit?: number; search?: string; role?: "USER" | "ADMIN"; status?: "ACTIVE" | "BLOCKED"; sort?: "newest" | "oldest" | "name"; country?: string; region?: string; city?: string; marketing?: "true" | "false" }>({
      query: (query) => `/admin/users?${toSearchParams(query).toString()}`,
      transformResponse: unwrapPage<AdminCustomer>,
      providesTags: ["Customers"],
    }),
    // Where customers live (by their default address): countries, a country's regions, or a region's cities.
    getCustomerLocations: builder.query<CustomerLocation[], { country?: string; region?: string }>({
      query: (query) => `/admin/users/locations?${toSearchParams(query).toString()}`,
      transformResponse: unwrap<CustomerLocation[]>,
      providesTags: ["Customers"],
    }),
    getAdminUserSummary: builder.query<{ total: number; active: number; blocked: number; admins: number; returning: number }, void>({
      query: () => "/admin/users/summary",
      transformResponse: unwrap<{ total: number; active: number; blocked: number; admins: number; returning: number }>,
      providesTags: ["Customers"],
    }),
    setUserStatus: builder.mutation<AuthUser, { id: string; status: "ACTIVE" | "BLOCKED" }>({
      query: ({ id, status }) => ({ url: `/admin/users/${encodeURIComponent(id)}/status`, method: "PATCH", body: { status } }),
      transformResponse: unwrap<AuthUser>,
      invalidatesTags: ["Customers"],
    }),
    createAdmin: builder.mutation<AuthUser, { firstName: string; lastName: string; email: string; phoneNumber?: string; password: string }>({
      query: (body) => ({ url: "/admin/users/admins", method: "POST", body }),
      transformResponse: unwrap<AuthUser>,
      invalidatesTags: ["Customers"],
    }),
    deleteUser: builder.mutation<null, string>({
      query: (id) => ({ url: `/admin/users/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Customers"],
    }),

    getUploadSignature: builder.mutation<UploadSignature, UploadFolder>({
      query: (folder) => ({ url: "/admin/uploads/signature", params: { folder } }),
      transformResponse: unwrap<UploadSignature>,
    }),
  }),
});

export const {
  useGetAdminDashboardQuery,
  useGetAdminProductsQuery,
  useGetAdminProductSummaryQuery,
  useGetAdminProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useSetProductStatusMutation,
  useUpdateVariantStockMutation,
  useDeleteProductMutation,
  useGetAdminOptionsQuery,
  useCreateOptionMutation,
  useUpdateOptionMutation,
  useDeleteOptionMutation,
  useGetAdminOrdersQuery,
  useGetAdminOrderSummaryQuery,
  useGetExchangeRateQuery,
  useUpdateAdminOrderStatusMutation,
  useAdminCancelOrderMutation,
  useGetAdminUsersQuery,
  useGetAdminUserSummaryQuery,
  useGetCustomerLocationsQuery,
  useSetUserStatusMutation,
  useCreateAdminMutation,
  useDeleteUserMutation,
  useGetUploadSignatureMutation,
} = adminApi;
