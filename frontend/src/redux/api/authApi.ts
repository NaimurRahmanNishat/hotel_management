// src/redux/api/authApi.ts
import {
  AuthUser,
  clearCredentials,
  setAuthInitialized,
  setCredentials,
  setRequires2FA,
} from '../features/auth/authSlice';
import { baseApi } from './baseApi';

interface RegisterRequest {
  email: string;
  password: string;
  confirm_password: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  requires_2fa: boolean;
  user?: AuthUser;
  message?: string;
}

interface Verify2FARequest {
  code: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<{ message: string; user: AuthUser }, RegisterRequest>({
      query: (payload) => ({
        url: '/auth/register/',
        method: 'POST',
        body: payload,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data.user));
        } catch {
          // validation error
        }
      },
    }),

    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login/',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data.requires_2fa) {
            dispatch(setRequires2FA(true));
          } else if (data.user) {
            dispatch(setCredentials(data.user));
          }
        } catch {
          // এরর কম্পোনেন্ট লেভেলে হ্যান্ডেল হবে
        }
      },
    }),

    verify2FA: builder.mutation<{ user: AuthUser }, Verify2FARequest>({
      query: (payload) => ({
        url: '/auth/2fa/verify/',
        method: 'POST',
        body: payload,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data.user));
        } catch {
          // Invalid OTP
        }
      },
    }),

    setup2FA: builder.mutation<{ otpauth_url: string }, void>({
      query: () => ({
        url: '/auth/2fa/setup/',
        method: 'POST',
      }),
    }),

    enable2FA: builder.mutation<{ detail: string }, Verify2FARequest>({
      query: (payload) => ({
        url: '/auth/2fa/enable/',
        method: 'POST',
        body: payload,
      }),
      // ২এফএ চালু হলে getMe অটোমেটিক রি-ফেচ হয়ে Redux আপডেট করবে
      invalidatesTags: ['Auth'],
    }),

    // পেজ রিলোড হলে HttpOnly কুকি থেকে ইউজারের বর্তমান সেশন ভেরিফাই করা
    getMe: builder.query<AuthUser, void>({
      query: () => '/auth/me/',
      providesTags: ['Auth'],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials(data));
        } catch {
          dispatch(setAuthInitialized());
        }
      },
    }),

    logout: builder.mutation<void, void>({
      query: () => ({
        url: '/auth/logout/',
        method: 'POST',
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          // API ফেল করলেও ক্লায়েন্ট স্টেট এবং সব ক্যাশ (PII, Folios) মুছে ফেলা
          dispatch(clearCredentials());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useVerify2FAMutation,
  useSetup2FAMutation,
  useEnable2FAMutation,
  useGetMeQuery,
  useLogoutMutation,
} = authApi;