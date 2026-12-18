import { baseApi, unwrap } from "../../api/baseApi";
import type { Address, AddressInput } from "../../../types/api";

/** The signed-in customer's address book. Changing it also refreshes the profile (default address). */
export const addressApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyAddresses: builder.query<Address[], void>({
      query: () => "/users/me/addresses",
      transformResponse: unwrap<Address[]>,
      providesTags: ["Addresses"],
    }),
    createAddress: builder.mutation<Address, AddressInput>({
      query: (body) => ({ url: "/users/me/addresses", method: "POST", body }),
      transformResponse: unwrap<Address>,
      invalidatesTags: ["Addresses", "User"],
    }),
    updateAddress: builder.mutation<Address, AddressInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/users/me/addresses/${encodeURIComponent(id)}`, method: "PUT", body }),
      transformResponse: unwrap<Address>,
      invalidatesTags: ["Addresses", "User"],
    }),
    setDefaultAddress: builder.mutation<Address, string>({
      query: (id) => ({ url: `/users/me/addresses/${encodeURIComponent(id)}/default`, method: "POST" }),
      transformResponse: unwrap<Address>,
      invalidatesTags: ["Addresses", "User"],
    }),
    deleteAddress: builder.mutation<null, string>({
      query: (id) => ({ url: `/users/me/addresses/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Addresses", "User"],
    }),
  }),
});

export const { useGetMyAddressesQuery, useCreateAddressMutation, useUpdateAddressMutation, useSetDefaultAddressMutation, useDeleteAddressMutation } = addressApi;
