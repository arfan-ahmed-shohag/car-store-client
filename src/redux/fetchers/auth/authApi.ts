import { baseApi, unwrap } from "../../api/baseApi";
import type { ApiEnvelope, AuthPayload, AuthUser, UploadSignature } from "../../../types/api";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  confirmPassword?: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthPayload, LoginInput>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      transformResponse: unwrap<AuthPayload>,
    }),
    register: builder.mutation<AuthPayload, RegisterInput>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      transformResponse: unwrap<AuthPayload>,
    }),
    /** Revokes the refresh token server-side and clears its cookie. */
    logout: builder.mutation<null, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    getMe: builder.query<AuthUser, void>({
      query: () => "/auth/me",
      transformResponse: unwrap<AuthUser>,
      providesTags: ["User"],
    }),
    /** Signs out every other session and returns a fresh one for this browser. */
    changePassword: builder.mutation<AuthPayload, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: "/auth/change-password", method: "PATCH", body }),
      transformResponse: unwrap<AuthPayload>,
    }),
    updateMe: builder.mutation<AuthUser, Partial<Omit<AuthUser, 'id' | 'email' | 'role' | 'status' | 'fullName' | 'createdAt'>>>({
      query: (body) => ({ url: '/users/me', method: 'PATCH', body }),
      transformResponse: unwrap<AuthUser>,
      invalidatesTags: ['User'],
    }),
    getAvatarSignature: builder.mutation<UploadSignature, void>({
      query: () => ({ url: "/uploads/avatar-signature", method: "GET" }),
      transformResponse: (response: ApiEnvelope<UploadSignature>) => response.data,
    }),
    /** Always succeeds with the same message, whether or not the email has an account. */
    forgotPassword: builder.mutation<string, { email: string }>({
      query: (body) => ({ url: "/auth/forgot-password", method: "POST", body }),
      transformResponse: (response: ApiEnvelope<null>) => response.message,
    }),
    verifyResetToken: builder.query<boolean, string>({
      query: (token) => ({ url: "/auth/reset-password/verify", method: "POST", body: { token } }),
      transformResponse: (response: ApiEnvelope<{ valid: boolean }>) => response.data.valid,
    }),
    resetPassword: builder.mutation<string, { token: string; password: string; confirmPassword: string }>({
      query: (body) => ({ url: "/auth/reset-password", method: "POST", body }),
      transformResponse: (response: ApiEnvelope<null>) => response.message,
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetMeQuery,
  useChangePasswordMutation,
  useUpdateMeMutation,
  useGetAvatarSignatureMutation,
  useForgotPasswordMutation,
  useVerifyResetTokenQuery,
  useResetPasswordMutation,
} = authApi;
