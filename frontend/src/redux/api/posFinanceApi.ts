// src/redux/api/posFinanceApi.ts
import { baseApi } from './baseApi';

export interface Outlet {
  id: number;
  name: string;
  outlet_type: string;
  is_active: boolean;
}

export interface MenuItem {
  id: number;
  outlet: number;
  outlet_name: string;
  name: string;
  category: string;
  price: string;
  is_available: boolean;
}

export interface TaxRule {
  id: number;
  name: string;
  rate_percent: string;
  applies_to: 'Room' | 'F&B' | 'Spa' | 'Banquet' | 'All';
  is_active: boolean;
}

export interface POSOrderItem {
  id: string;
  menu_item: number;
  menu_item_name: string;
  quantity: number;
  unit_price: string;
  notes: string;
}

export interface POSOrder {
  id: string;
  outlet: number;
  outlet_name: string;
  folio: string | null;
  folio_number: string | null;
  table_or_room_no: string;
  subtotal: string;
  tax_amount: string;
  service_charge: string;
  total_amount: string;
  status: 'Open' | 'Preparing' | 'Billed_to_Room' | 'Paid' | 'Void';
  items: POSOrderItem[];
  created_at: string;
}

export interface FolioItem {
  id: string;
  item_type: string;
  description: string;
  base_amount: string;
  tax_amount: string;
  service_charge: string;
  total_amount: string;
  is_voided: boolean;
  void_reason: string;
  posted_by_email: string;
  approved_by_email: string | null;
  posted_at: string;
}

export interface Payment {
  id: string;
  amount: string;
  method: 'Card_Token' | 'Cash' | 'MFS' | 'Bank_Transfer' | 'Corporate';
  transaction_ref: string;
  is_refund: boolean;
  received_by_email: string;
  paid_at: string;
}

export interface Folio {
  id: string;
  folio_number: string;
  booking: string | null;
  booking_ref: string | null;
  guest: string;
  guest_name: string;
  guest_phone: string;
  total_charges: string;
  total_paid: string;
  balance_due: string;
  status: 'Open' | 'Settled' | 'Corporate_Due';
  closed_at: string | null;
  items: FolioItem[];
  payments: Payment[];
}

export interface BanquetHall {
  id: number;
  name: string;
  max_capacity: number;
  slot_rate: string;
  description: string;
}

export interface EventBooking {
  id: string;
  banquet_hall: number;
  hall_name: string;
  guest: string;
  guest_name: string;
  folio: string | null;
  event_name: string;
  event_date: string;
  start_time: string;
  end_time: string;
  expected_guests: number;
  total_amount: string;
  status: string;
}

export interface FinanceSummary {
  net_revenue_collected: string;
  total_refunds: string;
  total_folio_charges: string;
  outstanding_receivables: string;
  open_folios_count: number;
  pos_total_sales: string;
}

export interface ExecutiveDashboardData {
  year: number;
  kpis: {
    net_revenue_collected: string;
    total_refunds: string;
    total_folio_charges: string;
    outstanding_receivables: string;
    open_folios_count: number;
    pos_total_sales: string;
    occupancy_rate: number;
    total_rooms: number;
    occupied_rooms: number;
    vacant_rooms: number;
    ooo_rooms: number;
    active_bookings_count: number;
    active_staff_count: number;
    pending_hk_tasks: number;
    open_maintenance: number;
    low_stock_alerts: number;
  };
  revenue_mix: {
    rooms: number;
    pos: number;
    banquet: number;
  };
  monthly_revenue: {
    month: string;
    collected_revenue: number;
    pos_sales: number;
  }[];
  recent_bookings: {
    id: string;
    booking_ref: string;
    guest__full_name: string;
    status: string;
    total_estimated: string;
    created_at: string;
  }[];
  recent_audits: {
    id: number;
    action: string;
    table_name: string;
    user__email: string | null;
    ip_address: string | null;
    timestamp: string;
  }[];
}

export interface PublicOutletCatalog {
  id: number;
  name: string;
  outlet_type: string;
  items: { id: number; name: string; category: string; price: string }[];
}

export const posFinanceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOutlets: builder.query<Outlet[], void>({
      query: () => '/pos-finance/outlets/',
      providesTags: ['Outlet'],
    }),
    createOutlet: builder.mutation<Outlet, { name: string; outlet_type: string }>({
      query: (body) => ({ url: '/pos-finance/outlets/', method: 'POST', body }),
      invalidatesTags: ['Outlet'],
    }),
    getMenuItems: builder.query<MenuItem[], number | void>({
      query: (outletId) => ({
        url: '/pos-finance/menu-items/',
        params: outletId ? { outlet_id: outletId } : undefined,
      }),
      providesTags: ['MenuItem'],
    }),
    createMenuItem: builder.mutation<
      MenuItem,
      { outlet: number; name: string; category: string; price: string }
    >({
      query: (body) => ({ url: '/pos-finance/menu-items/', method: 'POST', body }),
      invalidatesTags: ['MenuItem'],
    }),

    getPOSOrders: builder.query<POSOrder[], { kitchen?: boolean } | void>({
      query: (params) => ({
        url: '/pos-finance/orders/',
        params: params?.kitchen ? { kitchen: 'true' } : undefined,
      }),
      providesTags: ['POSOrder'],
    }),
    createPOSOrder: builder.mutation<
      POSOrder,
      {
        outlet_id: number;
        folio_id?: string | null;
        table_or_room_no: string;
        items: { menu_item_id: number; quantity: number; notes?: string }[];
      }
    >({
      query: (body) => ({ url: '/pos-finance/orders/', method: 'POST', body }),
      invalidatesTags: ['POSOrder', 'Folio'],
    }),
    updatePOSOrderStatus: builder.mutation<POSOrder, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/pos-finance/orders/${id}/status/`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['POSOrder'],
    }),

    getTaxRules: builder.query<TaxRule[], void>({
      query: () => '/pos-finance/taxes/',
      providesTags: ['Folio'],
    }),
    createTaxRule: builder.mutation<
      TaxRule,
      { name: string; rate_percent: string; applies_to: string }
    >({
      query: (body) => ({ url: '/pos-finance/taxes/', method: 'POST', body }),
      invalidatesTags: ['Folio'],
    }),

    getFolios: builder.query<Folio[], string | void>({
      query: (status) => ({
        url: '/pos-finance/folios/',
        params: status ? { status } : undefined,
      }),
      providesTags: ['Folio'],
    }),
    getFolioDetail: builder.query<Folio, string>({
      query: (id) => `/pos-finance/folios/${id}/`,
      providesTags: ['Folio', 'Payment'],
    }),
    createPayment: builder.mutation<
      Payment,
      {
        folioId: string;
        amount: string;
        method: string;
        transaction_ref?: string;
        is_refund?: boolean;
        idempotencyKey?: string;
      }
    >({
      query: ({ folioId, idempotencyKey, ...body }) => ({
        url: `/pos-finance/folios/${folioId}/payments/`,
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
        body,
      }),
      invalidatesTags: ['Folio', 'Payment'],
    }),
    voidFolioItem: builder.mutation<
      FolioItem,
      { itemId: string; void_reason: string; otp_code?: string; password?: string }
    >({
      query: ({ itemId, ...body }) => ({
        url: `/pos-finance/folio-items/${itemId}/void/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Folio', 'AuditLog'],
    }),

    getBanquetHalls: builder.query<BanquetHall[], void>({
      query: () => '/pos-finance/banquet/halls/',
      providesTags: ['EventBooking'],
    }),
    createBanquetHall: builder.mutation<
      BanquetHall,
      { name: string; max_capacity: number; slot_rate: string; description?: string }
    >({
      query: (body) => ({ url: '/pos-finance/banquet/halls/', method: 'POST', body }),
      invalidatesTags: ['EventBooking'],
    }),
    getEventBookings: builder.query<EventBooking[], void>({
      query: () => '/pos-finance/banquet/events/',
      providesTags: ['EventBooking', 'Folio'],
    }),
    createEventBooking: builder.mutation<
      EventBooking,
      {
        banquet_hall: number;
        guest: string;
        event_name: string;
        event_date: string;
        start_time: string;
        end_time: string;
        expected_guests: number;
      }
    >({
      query: (body) => ({ url: '/pos-finance/banquet/events/', method: 'POST', body }),
      invalidatesTags: ['EventBooking', 'Folio'],
    }),

    getFinanceSummary: builder.query<FinanceSummary, void>({
      query: () => '/pos-finance/reports/summary/',
      providesTags: ['Folio', 'Payment', 'POSOrder'],
    }),

    getExecutiveDashboard: builder.query<ExecutiveDashboardData, number | void>({
      query: (year) => ({
        url: '/pos-finance/reports/executive/',
        params: year ? { year } : undefined,
      }),
      providesTags: ['Folio', 'Payment', 'POSOrder', 'Booking', 'Room', 'AuditLog'],
    }),

    getPublicDiningSpa: builder.query<PublicOutletCatalog[], void>({
      query: () => '/pos-finance/public/dining-spa/',
      providesTags: ['Outlet', 'MenuItem'],
    }),
    getPublicBanquetHalls: builder.query<BanquetHall[], void>({
      query: () => '/pos-finance/public/banquet-halls/',
      providesTags: ['EventBooking'],
    }),
  }),
});

export const {
  useGetOutletsQuery,
  useCreateOutletMutation,
  useGetMenuItemsQuery,
  useCreateMenuItemMutation,
  useGetPOSOrdersQuery,
  useCreatePOSOrderMutation,
  useUpdatePOSOrderStatusMutation,
  useGetTaxRulesQuery,
  useCreateTaxRuleMutation,
  useGetFoliosQuery,
  useGetFolioDetailQuery,
  useCreatePaymentMutation,
  useVoidFolioItemMutation,
  useGetBanquetHallsQuery,
  useCreateBanquetHallMutation,
  useGetEventBookingsQuery,
  useCreateEventBookingMutation,
  useGetFinanceSummaryQuery,
  useGetExecutiveDashboardQuery,
  useGetPublicDiningSpaQuery,
  useGetPublicBanquetHallsQuery
} = posFinanceApi;
