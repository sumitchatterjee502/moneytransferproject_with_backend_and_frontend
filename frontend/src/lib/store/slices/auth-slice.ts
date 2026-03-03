import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface User {
  id: string;
  name?: string;
  email?: string;
}

// Example: Add Email to the slice state and a reducer to set it

interface Email {
  userId?: string;
  otp?: number;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  emailData?: Email | null; // Add email to state
}

// In initialState:
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  emailData: null,
};
// In reducers:
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    clearUser: (state) => {
      state.user = null;
      state.isAuthenticated = false;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setEmailData: (state, action: PayloadAction<Email>) => {
      state.emailData = action.payload;
    },
    clearEmailData: (state) => {
      state.emailData = null;
    },
  },
});

export const { setUser, clearUser, setLoading, setEmailData, clearEmailData } = authSlice.actions;
export default authSlice.reducer; 