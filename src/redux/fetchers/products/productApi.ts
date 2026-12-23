import { baseApi, unwrap, unwrapPage } from "../../api/baseApi";
import type { ApiEnvelope, CatalogOptions, Currency, HomeContent, Paged, ProductCard, ProductDetail, Review, ReviewEligibility } from "../../../types/api";

export type ProductSort = "newest" | "price-asc" | "price-desc" | "year-desc" | "mileage-asc" | "rating-desc" | "name-asc";

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  brand?: string[];
  model?: string[];
  bodyType?: string[];
  fuelType?: string[];
  category?: string[];
  warranty?: string[];
  color?: string[];
  condition?: string[];
  availability?: "in-stock" | "out-of-stock";
  currency?: Currency;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  sort?: ProductSort;
}

export interface ReviewPageMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
  average: number;
  count: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
}

/** Builds a query string, repeating keys for arrays (?brand=a&brand=b) and skipping empty values. */
export function toSearchParams(query: object): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
    else params.set(key, String(value));
  }
  return params;
}

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomeContent: builder.query<HomeContent, void>({
      query: () => "/content/home",
      transformResponse: unwrap<HomeContent>,
      providesTags: ["Content", "Cars"],
    }),
    getCatalogOptions: builder.query<CatalogOptions, void>({
      query: () => "/catalog/options",
      transformResponse: unwrap<CatalogOptions>,
      providesTags: ["Options"],
    }),
    getProducts: builder.query<Paged<ProductCard>, ProductQuery>({
      query: (query) => `/products?${toSearchParams(query).toString()}`,
      transformResponse: unwrapPage<ProductCard>,
      providesTags: ["Cars"],
    }),
    getProduct: builder.query<ProductDetail, string>({
      query: (idOrSlug) => `/products/${encodeURIComponent(idOrSlug)}`,
      transformResponse: unwrap<ProductDetail>,
      providesTags: (_result, _error, id) => [{ type: "Cars", id }],
    }),
    /** Full details for 2 to 4 cars, in the order given. */
    compareProducts: builder.query<ProductDetail[], string[]>({
      query: (ids) => `/products/compare?ids=${ids.map(encodeURIComponent).join(",")}`,
      transformResponse: unwrap<ProductDetail[]>,
      providesTags: ["Cars"],
    }),
    getSimilarProducts: builder.query<ProductCard[], string>({
      query: (idOrSlug) => `/products/${encodeURIComponent(idOrSlug)}/similar`,
      transformResponse: unwrap<ProductCard[]>,
      providesTags: ["Cars"],
    }),
    getProductReviews: builder.query<{ items: Review[]; meta: ReviewPageMeta }, { idOrSlug: string; page?: number; limit?: number }>({
      query: ({ idOrSlug, page = 1, limit = 10 }) => `/products/${encodeURIComponent(idOrSlug)}/reviews?page=${page}&limit=${limit}`,
      transformResponse: (response: ApiEnvelope<Review[]>) => ({ items: response.data, meta: response.meta as unknown as ReviewPageMeta }),
      providesTags: ["Reviews"],
    }),
    getReviewEligibility: builder.query<ReviewEligibility, string>({
      query: (productId) => `/products/${encodeURIComponent(productId)}/reviews/eligibility`,
      transformResponse: unwrap<ReviewEligibility>,
      providesTags: ["Reviews", "Orders"],
    }),
    createReview: builder.mutation<Review, { productId: string; rating: number; comment: string }>({
      query: ({ productId, ...body }) => ({ url: `/products/${productId}/reviews`, method: "POST", body }),
      transformResponse: unwrap<Review>,
      invalidatesTags: ["Reviews", "Cars"],
    }),
    subscribeNewsletter: builder.mutation<null, { email: string }>({
      query: (body) => ({ url: "/newsletter", method: "POST", body }),
    }),
    sendContactMessage: builder.mutation<null, { name: string; email: string; message: string }>({
      query: (body) => ({ url: "/contact", method: "POST", body }),
    }),
  }),
});

export const {
  useGetHomeContentQuery,
  useGetCatalogOptionsQuery,
  useGetProductsQuery,
  useCompareProductsQuery,
  useGetProductQuery,
  useGetSimilarProductsQuery,
  useGetProductReviewsQuery,
  useGetReviewEligibilityQuery,
  useCreateReviewMutation,
  useSubscribeNewsletterMutation,
  useSendContactMessageMutation,
} = productApi;
