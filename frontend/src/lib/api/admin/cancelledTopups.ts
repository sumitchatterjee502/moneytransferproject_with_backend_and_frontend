// src/lib/api/admin/cancelledTopups.ts
import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type CancelledTxn = {
  txnId: string;
  id: number;
  productId: string;
  transactionRef: string;
  paymentRef: string | null;
  transactionType: number;
  userId: string;
  mno: string;
  currency: string;
  mobile: string;
  meterNumber: string | null;
  countryCode: string;
  amount: string;
  status: string | number;
  transactionDescription: string;
  transactionStatus: number; // 6 = cancelled
  webHookStatus: number;
  discount: string | null;
  message: string | null;
  rechargeData: string | null;
  notes: string | null;
  fee: string;
  totalPayable: string | null;
  exchangeRate: string | null;
  feeDetails: string | null;
  createdAt: string;
  updatedAt: string;
  user: unknown | null;
  cancelledByName: string
};

export type CancelledResponse = {
  error: boolean;
  message: string;
  responseData: {
    total: number;
    page: number;
    perPage: number;
    transactions: CancelledTxn[];
  };
};

export type CancelledRequest = {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  keyword?: string;
};

/**
 * Fetch cancelled top-up transactions
 */
export async function getCancelledTransactions(
  token: string,
  payload: CancelledRequest
): Promise<CancelledResponse> {
  // const url = `${process.env.NEXT_PUBLIC_API_URL}/api/admin/transactions/cancelled`;
  const url  = `admin/transactions/cancelled`;

  const res = await adminAxiosInstance.post<CancelledResponse>(url, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  return res.data;
}

/**
 * Initiate refund request for a transaction
 * @param token Access token
 * @param transactionId Transaction ID to refund
 * @param reason Reason for refund
 * @param transactionType Type of transaction (e.g., airtime, electricity)
 */
export async function requestRefund(
  token: string,
  transactionId: number,
  reason = "Customer requested refund",
  transactionType: number
): Promise<{ error: boolean; message: string }> {
  // const url = `${process.env.NEXT_PUBLIC_API_URL}/api/admin/transactions/airtime-electricity/refund/request`;
  const url = `admin/transactions/airtime-electricity/refund/request`;

  const res = await adminAxiosInstance.post(
    url,
    { transactionId, reason, transactionType },
    { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
  );

  return res.data;
}
