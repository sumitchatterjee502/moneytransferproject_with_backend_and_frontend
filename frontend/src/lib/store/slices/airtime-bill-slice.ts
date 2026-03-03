import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AirTimeBillState {
  transactionRef: string | null;
  createTransactioDetails:object | null;
  transactioDetails: object | null;
}

const initialState: AirTimeBillState = {
  transactionRef: null,
  createTransactioDetails:null,
  transactioDetails: null,
};

const airTimeBillSlice = createSlice({
  name: 'airTimeBill',
  initialState,
  reducers: {
    setTransactionRef(state, action: PayloadAction<string | null>) {
      state.transactionRef = action.payload;
    },
    setCreateTransactionDetails(state, action: PayloadAction<object | null>) {
      state.createTransactioDetails = action.payload;
    },
    setTransactionDetails(state, action: PayloadAction<object | null>) {
      state.transactioDetails = action.payload;
    },
    // ... other reducers ...
  },
});

export const { setTransactionRef,setTransactionDetails ,setCreateTransactionDetails} = airTimeBillSlice.actions;
export default airTimeBillSlice.reducer;

