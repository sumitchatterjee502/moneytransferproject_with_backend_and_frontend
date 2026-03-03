// src/lib/api/admin/cardsApproval.ts
import { adminAxiosInstance } from "@/utils/axios";

/** Filters you can send */
export type FirstCardPaymentsFilters = {
  keyword?: string;
  status?: string;
  page?: number;
  limit?: number;
};

export type FirstCardPayment = {
  id: number;
  userId: string;
  name_on_card: string;
  txnId: string | null;
  txnType: string | null;
  cardFingerprint: string | null;
  cardLast4: string;
  card_number: string;
  cardBrand: string | null;
  cardExpiryMonth: number;
  cardExpiryYear: number;
  amount: string;
  currency: string;
  status: string;
  makerUserId: string | null;
  checkerUserId: string | null;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: unknown | null;
};

export type FirstCardPaymentsListResponse = {
  total: number;
  list: FirstCardPayment[];
  page: number;
  limit: number;
};

/**
 * Fetch paginated list of first card payments
 */
export async function fetchFirstCardPayments(
  filters: FirstCardPaymentsFilters = {},
  token?: string
): Promise<FirstCardPaymentsListResponse> {
  const payload = {
    ...(filters.keyword ? { keyword: filters.keyword } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
  };

  const res = await adminAxiosInstance.post(
    "/admin/first-card-payments",
    payload,
    token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
  );

  // Normalize response shape
  const body = res?.data ?? {};
  const RD = body.responseData ?? body.data ?? body;

  const list = Array.isArray(RD?.list) ? RD.list : [];
  const total = Number(RD?.total ?? 0);
  const page = Number(RD?.page ?? payload.page);
  const limit = Number(RD?.limit ?? payload.limit);

  return { total, list, page, limit };
}

/** Approve a first card payment */
export async function approveFirstCardPayment(
  payload: {
    id: number;
    checkerUserId: string;
    decisionReason: string | null;
    txnType: string;
    txnId: string;
  },
  token?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await adminAxiosInstance.post(
      "/admin/first-card-payments/approve",
      payload,
      token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
    );

    const data = res?.data ?? {};
    return {
      success: !data.error,
      message: data.message || "Card payment approved successfully",
    };
  } catch (error: any) {
    console.error("Error approving first-card payment:", error);
    return {
      success: false,
      message: error?.response?.data?.message || "Failed to approve card payment",
    };
  }
}

/** Decline a first card payment */
export async function declineFirstCardPayment(
  id: number,
  checkerUserId: string,
  decisionReason: string,
  token?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await adminAxiosInstance.post(
      "/admin/first-card-payments/decline",
      { id, checkerUserId, decisionReason },
      token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
    );

    const data = res?.data ?? {};
    return {
      success: !data.error,
      message: data.message || "Card payment declined successfully",
    };
  } catch (error: any) {
    console.error("Error declining first-card payment:", error);
    return {
      success: false,
      message: error?.response?.data?.message || "Failed to decline card payment",
    };
  }
}

/** Helper to coerce string amount to number safely */
export function parseAmount(item: FirstCardPayment): number {
  const n = Number(item.amount);
  return Number.isNaN(n) ? 0 : n;
}
