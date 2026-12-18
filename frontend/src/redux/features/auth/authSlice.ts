import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type UserType = 'GUEST' | 'STAFF';
export type StaffRole =
  | 'Admin'
  | 'GM'
  | 'FrontDesk'
  | 'HK'
  | 'Chef'
  | 'HR'
  | 'Accountant'
  | 'Guest';

export interface AuthUser {
  id: string; // UUID
  email: string;
  user_type: UserType;
  role: StaffRole;
  is_2fa_enabled: boolean;
  is_active: boolean;
  department_name?: string | null;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  requires2FA: boolean;
  isInitialized: boolean; // অ্যাপ লোড হওয়ার পর /auth/me/ চেক হয়েছে কিনা
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  requires2FA: false,
  isInitialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<AuthUser>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.requires2FA = false;
      state.isInitialized = true;
    },
    setRequires2FA: (state, action: PayloadAction<boolean>) => {
      state.requires2FA = action.payload;
      state.isAuthenticated = false;
    },
    setAuthInitialized: (state) => {
      state.isInitialized = true;
    },
    clearCredentials: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.requires2FA = false;
      state.isInitialized = true;
    },
  },
});

export const {
  setCredentials,
  setRequires2FA,
  setAuthInitialized,
  clearCredentials,
} = authSlice.actions;

export default authSlice.reducer;
