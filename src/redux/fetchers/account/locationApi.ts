import { baseApi, unwrap } from "../../api/baseApi";
import type { LocationCountry, LocationOption } from "../../../types/api";

/**
 * Address dropdown data. It never changes while the app runs, so results are kept for a
 * long time and shared by every form that shows them.
 */
export const locationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCountries: builder.query<LocationCountry[], void>({
      query: () => "/locations/countries",
      transformResponse: unwrap<LocationCountry[]>,
      keepUnusedDataFor: 86_400,
    }),
    getRegions: builder.query<LocationOption[], string>({
      query: (country) => ({ url: "/locations/regions", params: { country } }),
      transformResponse: unwrap<LocationOption[]>,
      keepUnusedDataFor: 3600,
    }),
    getCities: builder.query<LocationOption[], string>({
      query: (region) => ({ url: "/locations/cities", params: { region } }),
      transformResponse: unwrap<LocationOption[]>,
      keepUnusedDataFor: 3600,
    }),
    getAreas: builder.query<LocationOption[], string>({
      query: (city) => ({ url: "/locations/areas", params: { city } }),
      transformResponse: unwrap<LocationOption[]>,
      keepUnusedDataFor: 3600,
    }),
    getPostOffices: builder.query<LocationOption[], string>({
      query: (area) => ({ url: "/locations/post-offices", params: { area } }),
      transformResponse: unwrap<LocationOption[]>,
      keepUnusedDataFor: 3600,
    }),
  }),
});

export const { useGetCountriesQuery, useGetRegionsQuery, useGetCitiesQuery, useGetAreasQuery, useGetPostOfficesQuery } = locationApi;
