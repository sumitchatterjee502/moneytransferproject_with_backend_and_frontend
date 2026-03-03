// src/lib/api/admin/refunded.ts
import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

/** ---- Types ---- */

export type RefundSource = "TOPUP" | "SEND_MONEY";

export interface RefundUser {
  userId: string;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  mobile: string;
  usertype: "USER" | "ADMIN" | string;
}

export interface RefundRecipient {
  id: number;
  firstName: string;
  lastName: string;
  mobile: string;
  city: string;
}

export interface RefundTransaction {
  id: string;
  source: RefundSource;
  transactionType: number | string;
  txnId: string;
  mno: string | null;
  meterNumber: string | null;
  status: string;
  amount: number | string;
  currency: string;

  // one of these is present depending on source
  user?: RefundUser;        // for TOPUP
  sender?: RefundUser | null;   // for SEND_MONEY
  recipient?: RefundRecipient | null;

  notes?: string | null;
  mobile?: string | null;
  createdAt: string;

  approvedByUserId?: string;
  approvedByUsername?: string;
  approvedByFirstName?: string;
  approvedByLastName?: string;
  approvedByRole?: string;
  approvedByName?: string;
}

/** API envelope returned by the backend */
export interface RefundApprovedApiEnvelope {
  error: boolean;
  message: string;
  responseData: {
    total: number;
    page: number;
    perPage: number;
    transactions: RefundTransaction[];
  };
}

/** Params you can send to the API */
export interface RefundFilters {
  page?: number;        // defaults to 1 on backend
  perPage?: number;     // defaults to 10 on backend
  keyword?: string;     // txnId, mobile, etc. (backend supported)
  startDate?: string;   // ISO string
  endDate?: string;     // ISO string
  source?: RefundSource;
  transactionType?: number | string;
}

/** Response shape this module returns */
export interface RefundApprovedResult {
  total: number;
  page: number;
  perPage: number;
  transactions: RefundTransaction[];
}

/** ---- Config ----
 * If you have NEXT_PUBLIC_API_BASE_URL set (recommended), we’ll use it.
 * Otherwise, you can pass a full baseUrl explicitly to the function.
 */
const DEFAULT_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  ""; // e.g. "http://sendbe.dapl.live:7009"

/** ---- API Call ---- */
export async function fetchRefundApproved(
  filters: RefundFilters = {},
  token?: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<RefundApprovedResult> {
  if (!baseUrl) {
    throw new Error(
      "API base URL not configured. Set NEXT_PUBLIC_API_BASE_URL or pass baseUrl."
    );
  }

  // const url = `${baseUrl.replace(/\/+$/, "")}/api/admin/transactions/refund-approved`;
  const url = `admin/transactions/refund-approved`;

  const { data } = await adminAxiosInstance.post<RefundApprovedApiEnvelope>(url, filters, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
    },
  });

  if (data.error) {
    throw new Error(data.message || "Failed to fetch refund-approved transactions");
  }

  return data.responseData;
}

/** Convenience helper to coerce amount to number if needed */
export function amountToNumber(amount: string | number): number {
  if (typeof amount === "number") return amount;
  const n = Number(amount);
  return Number.isNaN(n) ? 0 : n;
}
