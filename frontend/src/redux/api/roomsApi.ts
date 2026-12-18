// src/redux/api/roomsApi.ts
import { baseApi } from './baseApi';

export interface Amenity {
  id: number;
  name: string;
  category: string;
  icon_name: string;
}

export interface RoomImage {
  id: number;
  image_url: string;
  is_primary: boolean;
  sort_order: number;
}

export interface RatePlan {
  id: number;
  room_type: number;
  room_type_name: string;
  name: string;
  rate_amount: string;
  valid_from: string;
  valid_to: string;
  is_refundable: boolean;
}

export interface RoomType {
  id: number;
  name: string;
  max_adults: number;
  max_children: number;
  size_sqft: number;
  base_price: string;
  description: string;
  amenities: Amenity[];
  images: RoomImage[];
  rate_plans: RatePlan[];
  available_rooms_count?: number;
}

export type HKStatus = 'Dirty' | 'Cleaning' | 'Clean' | 'Inspected';
export type FOStatus = 'Vacant' | 'Occupied' | 'OOO';

export interface Room {
  id: number;
  room_type: number;
  room_type_name: string;
  base_price: string;
  room_number: string;
  floor: number;
  hk_status: HKStatus;
  fo_status: FOStatus;
  is_active: boolean;
}

export const roomsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Public Website
    getPublicCatalog: builder.query<RoomType[], void>({
      query: () => '/rooms/public/catalog/',
      providesTags: ['RoomType'],
    }),
    getPublicRoomTypeDetail: builder.query<RoomType, number>({
      query: (id) => `/rooms/public/catalog/${id}/`,
      providesTags: ['RoomType'],
    }),

    // Admin Setup
    getRoomTypes: builder.query<RoomType[], void>({
      query: () => '/rooms/types/',
      providesTags: ['RoomType'],
    }),
    createRoomType: builder.mutation<
      RoomType,
      {
        name: string;
        max_adults: number;
        max_children: number;
        size_sqft: number;
        base_price: string;
        description: string;
        amenity_ids?: number[];
      }
    >({
      query: (body) => ({ url: '/rooms/types/', method: 'POST', body }),
      invalidatesTags: ['RoomType'],
    }),
    uploadRoomImage: builder.mutation<RoomImage, { roomTypeId: number; formData: FormData }>({
      query: ({ roomTypeId, formData }) => ({
        url: `/rooms/types/${roomTypeId}/images/`,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['RoomType'],
    }),
    getAmenities: builder.query<Amenity[], void>({
      query: () => '/rooms/amenities/',
      providesTags: ['RoomType'],
    }),
    createAmenity: builder.mutation<Amenity, { name: string; category: string; icon_name?: string }>({
      query: (body) => ({ url: '/rooms/amenities/', method: 'POST', body }),
      invalidatesTags: ['RoomType'],
    }),
    getRatePlans: builder.query<RatePlan[], void>({
      query: () => '/rooms/rate-plans/',
      providesTags: ['RatePlan'],
    }),
    createRatePlan: builder.mutation<
      RatePlan,
      {
        room_type: number;
        name: string;
        rate_amount: string;
        valid_from: string;
        valid_to: string;
        is_refundable: boolean;
      }
    >({
      query: (body) => ({ url: '/rooms/rate-plans/', method: 'POST', body }),
      invalidatesTags: ['RatePlan', 'RoomType'],
    }),

    // Room Rack & Status
    getRoomRack: builder.query<Room[], { floor?: string; hk_status?: string; fo_status?: string } | void>({
      query: (params) => ({
        url: '/rooms/rack/',
        params: params || undefined,
      }),
      providesTags: ['Room'],
    }),
    createRoom: builder.mutation<Room, { room_type: number; room_number: string; floor: number }>({
      query: (body) => ({ url: '/rooms/rack/', method: 'POST', body }),
      invalidatesTags: ['Room', 'RoomType'],
    }),
    updateRoomStatus: builder.mutation<Room, { id: number; hk_status?: HKStatus; fo_status?: FOStatus }>({
      query: ({ id, ...body }) => ({
        url: `/rooms/${id}/status/`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Room'],
    }),
  }),
});

export const {
  useGetPublicCatalogQuery,
  useGetPublicRoomTypeDetailQuery,
  useGetRoomTypesQuery,
  useCreateRoomTypeMutation,
  useUploadRoomImageMutation,
  useGetAmenitiesQuery,
  useCreateAmenityMutation,
  useGetRatePlansQuery,
  useCreateRatePlanMutation,
  useGetRoomRackQuery,
  useCreateRoomMutation,
  useUpdateRoomStatusMutation,
} = roomsApi;
