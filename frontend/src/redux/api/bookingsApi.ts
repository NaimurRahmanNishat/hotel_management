// src/redux/api/bookingsApi.ts
import { baseApi } from './baseApi';
import { Room } from './roomsApi';

export interface Guest {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  vip_tier: 'Regular' | 'Silver' | 'Gold' | 'Platinum' | 'VVIP';
  loyalty_points: number;
  id_doc_type: 'Passport' | 'NID' | null;
  masked_id_doc: string | null;
  is_blacklisted: boolean;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CursorPaginatedResponse<T> {
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface StayingGuest {
  id: string;
  booking_room: string;
  full_name: string;
  phone: string;
  id_doc_type: 'Passport' | 'NID';
  masked_id_doc: string | null;
  is_primary_guest: boolean;
}

export interface BookingRoom {
  id: string;
  room: number;
  room_number: string;
  room_type_name: string;
  hk_status: string;
  rate_plan: number;
  rate_plan_name: string;
  check_in_date: string;
  check_out_date: string;
  actual_check_in: string | null;
  actual_check_out: string | null;
  nightly_rate: string;
  staying_guests: StayingGuest[];
}

export interface Booking {
  id: string;
  booking_ref: string;
  guest: string;
  guest_name: string;
  guest_phone: string;
  guest_vip_tier: string;
  source: 'Website' | 'Walk-in' | 'OTA' | 'Corporate';
  status: 'Pending' | 'Confirmed' | 'Checked_In' | 'Checked_Out' | 'Cancelled' | 'No_Show';
  total_estimated: string;
  folio_id: string | null;
  booking_rooms: BookingRoom[];
  created_at: string;
}

export interface GuestRequest {
  id: string;
  booking: string;
  booking_ref: string;
  request_type: 'Airport_Pickup' | 'Wakeup_Call' | 'Extra_Bed' | 'Butler' | 'Complaint';
  notes: string;
  scheduled_time: string | null;
  status: 'Pending' | 'In_Progress' | 'Completed';
  handled_by_code: string | null;
}

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    checkAvailability: builder.query<
      Room[],
      { check_in: string; check_out: string; room_type_id?: number }
    >({
      query: (params) => ({ url: '/bookings/availability/', params }),
    }),

    getGuests: builder.query<Guest[], string | void>({
      query: (search) => ({
        url: '/bookings/guests/',
        params: search ? { search } : undefined,
      }),
      providesTags: ['Guest'],
      keepUnusedDataFor: 0,
    }),
    createGuest: builder.mutation<Guest, Partial<Guest> & { id_doc?: string }>({
      query: (body) => ({ url: '/bookings/guests/', method: 'POST', body }),
      invalidatesTags: ['Guest'],
    }),
    revealGuestPII: builder.mutation<{ id_doc_type: string; id_doc: string }, string>({
      query: (guestId) => ({
        url: `/bookings/guests/${guestId}/reveal-pii/`,
        method: 'POST',
      }),
    }),

    getBookings: builder.query<PaginatedResponse<Booking>,{ status?: string; search?: string; page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: '/bookings/',
        params: params || undefined,
      }),
      providesTags: ['Booking'],
    }),

    getBookingDetail: builder.query<Booking, string>({
      query: (id) => `/bookings/${id}/`,
      providesTags: ['Booking'],
    }),
    createBooking: builder.mutation<
      Booking,
      {
        guest_id?: string;
        guest_full_name?: string;
        guest_phone?: string;
        guest_email?: string;
        room_id?: number;
        room_type_id?: number;
        rate_plan_id: number;
        check_in_date: string;
        check_out_date: string;
        promo_code?: string;
        source?: string;
      }
    >({
      query: (body) => ({ url: '/bookings/', method: 'POST', body }),
      invalidatesTags: ['Booking', 'Room', 'Guest'],
    }),
    checkInBooking: builder.mutation<Booking, string>({
      query: (id) => ({ url: `/bookings/${id}/check-in/`, method: 'POST' }),
      invalidatesTags: ['Booking', 'Room', 'Folio'],
    }),
    checkOutBooking: builder.mutation<Booking, { id: string; allow_corporate_due?: boolean }>({
      query: ({ id, allow_corporate_due }) => ({
        url: `/bookings/${id}/check-out/`,
        method: 'POST',
        body: { allow_corporate_due },
      }),
      invalidatesTags: ['Booking', 'Room', 'Folio', 'Housekeeping'],
    }),
    cancelBooking: builder.mutation<Booking, { id: string; no_show?: boolean }>({
      query: ({ id, no_show }) => ({
        url: `/bookings/${id}/cancel/`,
        method: 'POST',
        body: { no_show },
      }),
      invalidatesTags: ['Booking', 'Room'],
    }),
    addStayingGuest: builder.mutation<
      StayingGuest,
      {
        bookingRoomId: string;
        full_name: string;
        phone?: string;
        id_doc_type: 'Passport' | 'NID';
        id_doc: string;
        is_primary_guest?: boolean;
      }
    >({
      query: ({ bookingRoomId, ...body }) => ({
        url: `/bookings/rooms/${bookingRoomId}/staying-guests/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Booking', 'StayingGuest'],
    }),

    getGuestRequests: builder.query<CursorPaginatedResponse<GuestRequest>,{ cursor?: string; page_size?: number; status?: string } | void>({
      query: (params) => ({
        url: '/bookings/requests/',
        params: params || undefined,
      }),
      providesTags: ['GuestRequest'],
    }),

    createGuestRequest: builder.mutation<
      GuestRequest,
      { booking: string; request_type: string; notes: string; scheduled_time?: string }
    >({
      query: (body) => ({ url: '/bookings/requests/', method: 'POST', body }),
      invalidatesTags: ['GuestRequest'],
    }),
    updateGuestRequestStatus: builder.mutation<GuestRequest, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/bookings/requests/${id}/status/`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['GuestRequest'],
    }),

    confirmBooking: builder.mutation<Booking, string>({
      query: (id) => ({ url: `/bookings/${id}/confirm/`, method: 'POST' }),
      invalidatesTags: ['Booking'],
    }),
  }),
});

export const {
  useCheckAvailabilityQuery,
  useLazyCheckAvailabilityQuery,
  useGetGuestsQuery,
  useCreateGuestMutation,
  useRevealGuestPIIMutation,
  useGetBookingsQuery,
  useGetBookingDetailQuery,
  useCreateBookingMutation,
  useCheckInBookingMutation,
  useCheckOutBookingMutation,
  useCancelBookingMutation,
  useAddStayingGuestMutation,
  useGetGuestRequestsQuery,
  useCreateGuestRequestMutation,
  useUpdateGuestRequestStatusMutation,
  useConfirmBookingMutation
} = bookingsApi;
