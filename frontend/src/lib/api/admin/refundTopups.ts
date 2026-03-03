// src/lib/api/admin/refundTopups.ts
import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

const BASE = process.env.NEXT_PUBLIC_API_URL || "https://sendbe.dapl.live";

export type RefundTxn = {
  status: string | number;
  txnId: string;
  id: number;
  productId: string;
  transactionRef: string;
  paymentRef: string | null;
  transactionType: number;   // 1=Airtime, 2=Electricity
  userId: string;
  mno: string;
  currency: string;
  mobile: string;
  meterNumber: string | null;
  countryCode: string;
  amount: string;
  transactionDescription: string;
  transactionStatus: number; // 5 = refund requested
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
};

export type RefundListResponse = {
  error: boolean;
  message: string;
  responseData: {
    total: number;
    page: number;
    perPage: number;
    transactions: RefundTxn[];
  };
};

export type RefundListRequest = {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  keyword?: string;
};

/** Fetch transactions that are in "refund requested" state */
export async function getRefundRequestTransactions(
  token: string,
  payload: RefundListRequest
): Promise<RefundListResponse> {
  // const url = `${BASE}/api/admin/transactions/refund-requests`;
  const url = `admin/transactions/refund-requests`;
  const res = await adminAxiosInstance.post<RefundListResponse>(url, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  return res.data;
}

/* ---------------- NEW: Approve refund ---------------- */

export type ApproveRefundResponse = {
  error: boolean;
  message: string; // "Refund approved and processed"
  responseData: Array<{
    transactionId: number;
    refundReference: string; // e.g. "R-1760813637035"
  }>;
};

/**
 * Approve and process a refund for a transaction
 * POST {{base_url}}/api/admin/transactions/airtime-electricity/refund/approve
 */
export async function approveRefund(
  token: string,
  transactionId: number,
  transactionType: number
): Promise<ApproveRefundResponse> {
  // const url = `${BASE}/api/admin/transactions/airtime-electricity/refund/approve`;
  const url = `admin/transactions/airtime-electricity/refund/approve`;
  const res = await adminAxiosInstance.post<ApproveRefundResponse>(
    url,
    { transactionId , transactionType},
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
}

