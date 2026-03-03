import { combineReducers } from "@reduxjs/toolkit";
import authReducer from "./slices/auth-slice";
import airtimeBillReducer from './slices/airtime-bill-slice';
import electricityBillReducer from './slices/electricity-bill-slice';
import uiReducer from './slices/ui-slice'
import sendMoneyReducer from "./slices/send-money-slice";
export const rootReducer = combineReducers({
  auth: authReducer,
  airtimeBill: airtimeBillReducer,
  electricityBill: electricityBillReducer,
  sendMoney: sendMoneyReducer,
  ui:uiReducer,
}); 