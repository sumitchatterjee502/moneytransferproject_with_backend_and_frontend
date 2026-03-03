// src/lib/store/slices/send-money-slice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface SendMoneyState {
  transactionId: string | null;
}

const initialState: SendMoneyState = {
  transactionId: null,
};

const sendMoneySlice = createSlice({
  name: 'sendMoney',
  initialState,
  reducers: {
    setTransactionId(state, action: PayloadAction<string | null>) {
      state.transactionId = action.payload;  
    },
    clearTransactionId(state) {
      state.transactionId = null;
    },
  },
});

export const { setTransactionId, clearTransactionId } = sendMoneySlice.actions;
export default sendMoneySlice.reducer;
