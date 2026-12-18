import { baseApi, unwrap } from "../../api/baseApi";
import type { HeroSlide, HomeContent, Promotion } from "../../../types/api";

export interface AdminDeal {
  id: string;
  productId: string;
  priceUsd: number;
  priceBdt: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
  product: { id: string; name: string; slug: string; priceUsd: number; priceBdt: number };
}

export type SlideInput = Omit<HeroSlide, "id">;
export type PromotionInput = Omit<Promotion, "id">;
export interface DealInput { productId: string; priceUsd: number; priceBdt: number; startsAt?: string; endsAt: string; active: boolean }
export type NewsletterSetting = NonNullable<HomeContent["newsletter"]>;
export type CtaSetting = NonNullable<HomeContent["cta"]>;
export interface SettingValues { newsletter: NewsletterSetting; cta: CtaSetting }

const CONTENT = "/admin/content";
// Every change also refreshes the public home page cache ("Content").
const tags = ["Content"] as const;

export const contentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHeroSlides: builder.query<HeroSlide[], void>({ query: () => `${CONTENT}/hero-slides`, transformResponse: unwrap<HeroSlide[]>, providesTags: [...tags] }),
    saveHeroSlide: builder.mutation<HeroSlide, { id?: string; body: SlideInput }>({
      query: ({ id, body }) => ({ url: `${CONTENT}/hero-slides${id ? `/${encodeURIComponent(id)}` : ""}`, method: id ? "PUT" : "POST", body }),
      transformResponse: unwrap<HeroSlide>, invalidatesTags: [...tags],
    }),
    deleteHeroSlide: builder.mutation<null, string>({ query: (id) => ({ url: `${CONTENT}/hero-slides/${encodeURIComponent(id)}`, method: "DELETE" }), invalidatesTags: [...tags] }),

    getPromotions: builder.query<Promotion[], void>({ query: () => `${CONTENT}/promotions`, transformResponse: unwrap<Promotion[]>, providesTags: [...tags] }),
    savePromotion: builder.mutation<Promotion, { id?: string; body: PromotionInput }>({
      query: ({ id, body }) => ({ url: `${CONTENT}/promotions${id ? `/${encodeURIComponent(id)}` : ""}`, method: id ? "PUT" : "POST", body }),
      transformResponse: unwrap<Promotion>, invalidatesTags: [...tags],
    }),
    deletePromotion: builder.mutation<null, string>({ query: (id) => ({ url: `${CONTENT}/promotions/${encodeURIComponent(id)}`, method: "DELETE" }), invalidatesTags: [...tags] }),

    getDeals: builder.query<AdminDeal[], void>({ query: () => `${CONTENT}/deals`, transformResponse: unwrap<AdminDeal[]>, providesTags: [...tags] }),
    saveDeal: builder.mutation<AdminDeal, { id?: string; body: DealInput }>({
      query: ({ id, body }) => ({ url: `${CONTENT}/deals${id ? `/${encodeURIComponent(id)}` : ""}`, method: id ? "PUT" : "POST", body }),
      transformResponse: unwrap<AdminDeal>, invalidatesTags: [...tags, "Cars"],
    }),
    deleteDeal: builder.mutation<null, string>({ query: (id) => ({ url: `${CONTENT}/deals/${encodeURIComponent(id)}`, method: "DELETE" }), invalidatesTags: [...tags, "Cars"] }),

    getContentSetting: builder.query<SettingValues[keyof SettingValues] | null, keyof SettingValues>({
      query: (key) => `${CONTENT}/settings/${key}`,
      transformResponse: unwrap<SettingValues[keyof SettingValues] | null>,
      providesTags: [...tags],
    }),
    saveContentSetting: builder.mutation<unknown, { key: keyof SettingValues; body: SettingValues[keyof SettingValues] }>({
      query: ({ key, body }) => ({ url: `${CONTENT}/settings/${key}`, method: "PUT", body }),
      invalidatesTags: [...tags],
    }),
  }),
});

export const {
  useGetHeroSlidesQuery, useSaveHeroSlideMutation, useDeleteHeroSlideMutation,
  useGetPromotionsQuery, useSavePromotionMutation, useDeletePromotionMutation,
  useGetDealsQuery, useSaveDealMutation, useDeleteDealMutation,
  useGetContentSettingQuery, useSaveContentSettingMutation,
} = contentApi;
