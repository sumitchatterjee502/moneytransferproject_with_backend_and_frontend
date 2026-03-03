import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { StepOneFormValues } from "@/app/(protected)/electricity-bill/_schemas/stepOneFrom.schema";

type TransactionDetails = Record<string, any> | null;

interface ElectricityBillState {
  stepOneForm: StepOneFormValues | null;
  transactionRef: string | null;
  transactionDetails: TransactionDetails; // full API payload if you want it
}

const initialState: ElectricityBillState = {
  stepOneForm: null,
  transactionRef: null,
  transactionDetails: null,
};

const electricityBillSlice = createSlice({
  name: "electricityBill",
  initialState,
  reducers: {
    setStepOneForm(state, action: PayloadAction<StepOneFormValues | null>) {
      state.stepOneForm = action.payload;
    },
    setTransactionRef(state, action: PayloadAction<string | null>) {
      state.transactionRef = action.payload;
    },
    setTransactionDetails(state, action: PayloadAction<TransactionDetails>) {
      state.transactionDetails = action.payload;
    },
    resetElectricityBill(state) {
      state.stepOneForm = null;
      state.transactionRef = null;
      state.transactionDetails = null;
    },
  },
});

export const {
  setStepOneForm,
  setTransactionRef,
  setTransactionDetails,
  resetElectricityBill,
} = electricityBillSlice.actions;

export default electricityBillSlice.reducer;

// Optional handy selectors
export const selectElectricityBill = (state: any) => state.electricityBill as ElectricityBillState;
export const selectStepOneForm = (state: any) => (state.electricityBill as ElectricityBillState).stepOneForm;
export const selectTransactionRef = (state: any) => (state.electricityBill as ElectricityBillState).transactionRef;
export const selectTransactionDetails = (state: any) => (state.electricityBill as ElectricityBillState).transactionDetails;
