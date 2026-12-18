// src/redux/api/operationsApi.ts
import { baseApi } from './baseApi';

export interface HousekeepingTask {
  id: string;
  room: number;
  room_number: string;
  floor: number;
  assigned_to: string | null;
  assigned_to_code: string | null;
  inspected_by_code: string | null;
  task_type: string;
  status: 'Pending' | 'In_Progress' | 'Clean' | 'Inspected';
  notes: string;
  updated_at: string;
}

export interface MaintenanceTicket {
  id: string;
  room: number;
  room_number: string;
  reported_by_email: string;
  priority: 'Low' | 'Medium' | 'High' | 'Emergency';
  issue_summary: string;
  status: 'Open' | 'In_Progress' | 'Resolved';
  resolved_at: string | null;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
}

export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  current_stock: number;
  reorder_level: number;
  is_low_stock: boolean;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_name: string;
  ordered_by_code: string;
  approved_by_code: string | null;
  total_cost: string;
  status: 'Draft' | 'Approved' | 'Received' | 'Cancelled';
  order_date: string;
  items: { id: string; item_name: string; quantity: number; unit_cost: string }[];
}

export interface AuditLog {
  id: number;
  user_email: string | null;
  action: string;
  table_name: string;
  record_id: string;
  old_and_new_data: Record<string, unknown>;
  ip_address: string | null;
  timestamp: string;
}

export const operationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHousekeepingTasks: builder.query<HousekeepingTask[], string | void>({
      query: (status) => ({
        url: '/operations/housekeeping/',
        params: status ? { status } : undefined,
      }),
      providesTags: ['Housekeeping'],
    }),
    updateHousekeepingTask: builder.mutation<
      HousekeepingTask,
      { id: string; status: string; assigned_to?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/operations/housekeeping/${id}/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Housekeeping', 'Room'],
    }),

    getMaintenanceTickets: builder.query<MaintenanceTicket[], void>({
      query: () => '/operations/maintenance/',
      providesTags: ['Maintenance'],
    }),
    createMaintenanceTicket: builder.mutation<
      MaintenanceTicket,
      { room: number; priority: string; issue_summary: string; mark_room_ooo?: boolean }
    >({
      query: (body) => ({ url: '/operations/maintenance/', method: 'POST', body }),
      invalidatesTags: ['Maintenance', 'Room'],
    }),
    updateMaintenanceStatus: builder.mutation<MaintenanceTicket, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/operations/maintenance/${id}/`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Maintenance', 'Room'],
    }),

    getSuppliers: builder.query<Supplier[], void>({
      query: () => '/operations/suppliers/',
      providesTags: ['Inventory'],
    }),
    createSupplier: builder.mutation<Supplier, Partial<Supplier>>({
      query: (body) => ({ url: '/operations/suppliers/', method: 'POST', body }),
      invalidatesTags: ['Inventory'],
    }),
    getInventoryItems: builder.query<InventoryItem[], boolean | void>({
      query: (lowOnly) => ({
        url: '/operations/inventory/',
        params: lowOnly ? { low_stock: 'true' } : undefined,
      }),
      providesTags: ['Inventory'],
    }),
    createInventoryItem: builder.mutation<InventoryItem, Partial<InventoryItem>>({
      query: (body) => ({ url: '/operations/inventory/', method: 'POST', body }),
      invalidatesTags: ['Inventory'],
    }),
    recordStockMovement: builder.mutation<
      unknown,
      { item_id: number; movement_type: string; quantity: number; reference_note?: string }
    >({
      query: (body) => ({ url: '/operations/stock-movements/', method: 'POST', body }),
      invalidatesTags: ['Inventory'],
    }),

    getPurchaseOrders: builder.query<PurchaseOrder[], void>({
      query: () => '/operations/purchase-orders/',
      providesTags: ['PurchaseOrder'],
    }),
    createPurchaseOrder: builder.mutation<
      PurchaseOrder,
      {
        supplier_id: number;
        order_date: string;
        items: { item_id: number; quantity: number; unit_cost: string }[];
      }
    >({
      query: (body) => ({ url: '/operations/purchase-orders/', method: 'POST', body }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    actionPurchaseOrder: builder.mutation<PurchaseOrder, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/operations/purchase-orders/${id}/action/`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: ['PurchaseOrder', 'Inventory', 'AuditLog'],
    }),

    getAuditLogs: builder.query<AuditLog[], { action?: string; table?: string } | void>({
      query: (params) => ({
        url: '/operations/audit-logs/',
        params: params || undefined,
      }),
      providesTags: ['AuditLog'],
      keepUnusedDataFor: 0,
    }),
  }),
});

export const {
  useGetHousekeepingTasksQuery,
  useUpdateHousekeepingTaskMutation,
  useGetMaintenanceTicketsQuery,
  useCreateMaintenanceTicketMutation,
  useUpdateMaintenanceStatusMutation,
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useGetInventoryItemsQuery,
  useCreateInventoryItemMutation,
  useRecordStockMovementMutation,
  useGetPurchaseOrdersQuery,
  useCreatePurchaseOrderMutation,
  useActionPurchaseOrderMutation,
  useGetAuditLogsQuery,
} = operationsApi;
