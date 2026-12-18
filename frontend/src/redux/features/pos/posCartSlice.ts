// src/redux/features/pos/posCartSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface PosCartItem {
  menu_item_id: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

interface PosCartState {
  outletId: number | null;
  folioId: string;
  tableOrRoomNo: string;
  items: PosCartItem[];
}

const initialState: PosCartState = {
  outletId: null,
  folioId: '',
  tableOrRoomNo: '',
  items: [],
};

const posCartSlice = createSlice({
  name: 'posCart',
  initialState,
  reducers: {
    setOutlet: (state, action: PayloadAction<number>) => {
      if (state.outletId !== action.payload) {
        state.outletId = action.payload;
        state.items = []; // আউটলেট বদলালে কার্ট রিসেট হবে
      }
    },
    setFolioId: (state, action: PayloadAction<string>) => {
      state.folioId = action.payload;
    },
    setTableOrRoomNo: (state, action: PayloadAction<string>) => {
      state.tableOrRoomNo = action.payload;
    },
    addToCart: (
      state,
      action: PayloadAction<{ menu_item_id: number; name: string; price: string | number }>
    ) => {
      const existing = state.items.find(
        (item) => item.menu_item_id === action.payload.menu_item_id
      );
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({
          menu_item_id: action.payload.menu_item_id,
          name: action.payload.name,
          price: Number(action.payload.price),
          quantity: 1,
          notes: '',
        });
      }
    },
    incrementQuantity: (state, action: PayloadAction<number>) => {
      const item = state.items.find((i) => i.menu_item_id === action.payload);
      if (item && item.quantity < 100) {
        item.quantity += 1;
      }
    },
    decrementQuantity: (state, action: PayloadAction<number>) => {
      const item = state.items.find((i) => i.menu_item_id === action.payload);
      if (!item) return;
      if (item.quantity > 1) {
        item.quantity -= 1;
      } else {
        state.items = state.items.filter((i) => i.menu_item_id !== action.payload);
      }
    },
    removeFromCart: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter((i) => i.menu_item_id !== action.payload);
    },
    clearCart: (state) => {
      state.items = [];
      state.tableOrRoomNo = '';
      state.folioId = '';
    },
  },
});

export const {
  setOutlet,
  setFolioId,
  setTableOrRoomNo,
  addToCart,
  incrementQuantity,
  decrementQuantity,
  removeFromCart,
  clearCart,
} = posCartSlice.actions;

export default posCartSlice.reducer;
