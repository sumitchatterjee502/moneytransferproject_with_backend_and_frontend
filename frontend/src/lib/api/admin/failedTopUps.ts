// src/lib/api/admin/failedTopUps.ts
import { signOut } from "next-auth/react";
import toast from "react-hot-toast";

export type FailedElectricityTxn = {
    id: number;
    productId: string;
    transactionRef: string;
    paymentRef: string | null;
    transactionType: number;
    userId: string;
    mno: string;
    currency: string;
    mobile: string;
    meterNumber: string;
    countryCode: string;
    amount: string;
    transactionDescription: string;
    transactionStatus: number; // 0=pending, 2=failed, 3=success? (based on your API)
    webHookStatus: number;
    discount: string | null;
    message: string | null;
    rechargeData: unknown | null;
    notes: string | null;
    fee: string;
    totalPayable: string | null;
    exchangeRate: string | null;
    feeDetails: unknown | null;
    createdAt: string;
    updatedAt: string;
    user: unknown | null;
  };
  
  export type FailedElectricityResponse = {
    error: boolean;
    message: string;
    responseData: {
      total: number;
      page: number;
      perPage: number;
      transactions: FailedElectricityTxn[];
    };
  };
  
  type ListParams = {
    token: string;
    page?: number;   // 1-based
    limit?: number;
    keyword?: string;
    startDate?: string; // YYYY-MM-DD
    endDate?: string;   // YYYY-MM-DD
    baseUrl?: string;
  };
  
  const DEFAULT_BASE =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://sendbe.dapl.live:7009";

  let isSessionExpiredHandled = false;
  
  export async function getFailedElectricityTransactions({
    token,
    page,
    limit,
    keyword,
    startDate,
    endDate,
    baseUrl = DEFAULT_BASE,
  }: ListParams): Promise<FailedElectricityResponse> {
    // ✅ use baseUrl consistently
    const url = `${baseUrl}/api/admin/transactions/electricity/failed`;
  
    const body: Record<string, unknown> = {};
    if (typeof page === "number") body.page = page;
    if (typeof limit === "number") body.limit = limit;
    if (keyword && keyword.length > 0) body.keyword = keyword;
    if (startDate) body.startDate = startDate;
    if (endDate) body.endDate = endDate;
  
    try{
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Failed to fetch failed electricity txns (${res.status}): ${text || res.statusText}`
      );
    }
    return (await res.json()) as FailedElectricityResponse;
  }catch(error){
    if (
          error?.response?.data?.message === "Session Expired" &&
          error?.response?.data?.responseData?.[0]?.message === "jwt expired"
        ) {
          if (!isSessionExpiredHandled) {
            isSessionExpiredHandled = true;
            toast.error("Session expired! Please log in again.");
            signOut({ callbackUrl: "/signin" });
          }
        }
      } 
  }
  

  
  /* -------------------- UPDATE STATUS -------------------- */
  
  export type UpdateStatusPayload = {
    transactionId: number;
    newStatus: "SUCCESS" | "CANCELLED" ;
    note?: string;
  };
  
  export type UpdateStatusItem = {
    transactionId: number;
    previousStatus: number; // server returns number
    newStatus: string;      // server echoes string
    note?: string;
  };
  
  export type UpdateStatusResponse = {
    error: boolean;
    message: string;
    responseData: UpdateStatusItem[];
  };
  
  type UpdateParams = {
    token: string;
    payload: UpdateStatusPayload;
    baseUrl?: string;
  };
  
  export async function updateAirtimeElectricityStatus({
    token,
    payload,
    baseUrl = DEFAULT_BASE,
  }: UpdateParams): Promise<UpdateStatusResponse> {
    try{
    const url = `${baseUrl}/api/admin/transactions/airtime-electricity/update-status`;
  
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Failed to update status (${res.status}): ${text || res.statusText}`
      );
    }
    return (await res.json()) as UpdateStatusResponse;
  }catch(error){
    if (
          error?.response?.data?.message === "Session Expired" &&
          error?.response?.data?.responseData?.[0]?.message === "jwt expired"
        ) {
          if (!isSessionExpiredHandled) {
            isSessionExpiredHandled = true;
            toast.error("Session expired! Please log in again.");
            signOut({ callbackUrl: "/signin" });
          }
        }
      } 
  }
  