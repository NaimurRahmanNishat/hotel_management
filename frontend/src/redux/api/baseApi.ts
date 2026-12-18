// src/redux/api/baseApi.ts
/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
  createApi,
  fetchBaseQuery,
} from '@reduxjs/toolkit/query/react';
import { Mutex } from 'async-mutex';
import { clearCredentials } from '../features/auth/authSlice';

const mutex = new Mutex();

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^|;\\s*)(${name})=([^;]*)`));
  return match ? decodeURIComponent(match[3]) : null;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL || '/api/v1',
  credentials: 'include',
  cache: 'no-store',
  prepareHeaders: (headers, { endpoint }) => {
    if (typeof document !== 'undefined') {
      const csrfToken = getCookie('csrftoken');
      if (csrfToken) {
        headers.set('X-CSRFToken', csrfToken);
      }
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  await mutex.waitForUnlock();
  let result = await rawBaseQuery(args, api, extraOptions);

  const requestUrl = typeof args === 'string' ? args : args.url;
  const isAuthEndpoint =
    requestUrl.includes('/auth/login/') ||
    requestUrl.includes('/auth/refresh/') ||
    requestUrl.includes('/auth/2fa/verify/');

  if (result.error && result.error.status === 401 && !isAuthEndpoint) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await rawBaseQuery(
          { url: '/auth/refresh/', method: 'POST' },
          api,
          extraOptions
        );

        if (refreshResult.data) {
          result = await rawBaseQuery(args, api, extraOptions);
        } else {
          api.dispatch(clearCredentials());
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'Employee',
    'Roster',
    'Attendance',
    'Payroll',
    'RoomType',
    'Room',
    'RatePlan',
    'Guest',
    'Booking',
    'StayingGuest',
    'GuestRequest',
    'Outlet',
    'MenuItem',
    'POSOrder',
    'EventBooking',
    'Folio',
    'Payment',
    'Housekeeping',
    'Maintenance',
    'Inventory',
    'PurchaseOrder',
    'AuditLog',
  ],
  endpoints: () => ({}),
});
