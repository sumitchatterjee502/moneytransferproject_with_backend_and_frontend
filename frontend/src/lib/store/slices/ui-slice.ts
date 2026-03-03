import { createSlice } from "@reduxjs/toolkit";

type UiState = {
  pendingRequests: number;
};

const initialState: UiState = {
  pendingRequests: 0,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    startLoading(state) {
      state.pendingRequests += 1;
    },
    stopLoading(state) {
      state.pendingRequests = Math.max(0, state.pendingRequests - 1);
    },
  },
});

export const { startLoading, stopLoading } = uiSlice.actions;
export default uiSlice.reducer;