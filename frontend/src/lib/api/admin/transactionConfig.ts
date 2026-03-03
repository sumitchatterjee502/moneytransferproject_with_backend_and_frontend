// src/lib/api/admin/transactionConfig.ts
import { adminAxiosInstance } from "@/utils/axios";

/* =========================
   Types
   ========================= */

export type TransactionTypeApi =
  | "SEND_MONEY"
  | "AIRTIME"
  | "ELECTRICITY"
  | "TOPUP"
  | (string & {});

export type TransactionConfig = {
  id: number;
  transactionType: TransactionTypeApi;
  transactionFee: number;
  currency: string;
  minimumValue: number;
  maximumValue: number;
  minimumDenomination: number;
  transactionReferencePrefix: string;
  status: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ListTransactionConfigsFilters = {
  transactionType?: TransactionTypeApi | "";
  currency?: string;
  status?: boolean;
  page?: number;
  limit?: number;
};

export type GetByIdPayload = { id: number };

export type AddTransactionConfigPayload = {
  transactionType: TransactionTypeApi;
  transactionFee: number;
  currency: string;
  minimumValue: number;
  maximumValue: number;
  minimumDenomination: number;
  transactionReferencePrefix: string;
  status: boolean;
};

export type EditTransactionConfigPayload = {
  id: number;
  transactionFee?: number;
  minimumValue?: number;
  maximumValue?: number;
  minimumDenomination?: number;
  transactionReferencePrefix?: string;
  status?: boolean;
  priceList?: string[];
  priceListZwg?: string[];
};

type ApiListEnvelope = {
  error: boolean;
  message: string;
  responseData: {
    data: TransactionConfig[];
    pagination?: {
      currentPage?: number;
      totalPages?: number;
      totalItems?: number;
      itemsPerPage?: number;
    };
  };
};

type ApiItemEnvelope<T> = {
  error: boolean;
  message: string;
  responseData: T;
};

/* =========================
   Endpoints
   ========================= */

export async function listTransactionConfigs(
  token: string,
  filters: ListTransactionConfigsFilters
): Promise<ApiListEnvelope> {
  const res = await adminAxiosInstance.post<ApiListEnvelope>(
    // keep this relative: adminAxiosInstance baseURL should already include /api
    `admin/transaction-configs/list`,
    filters,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
}

export async function getTransactionConfigById(
  token: string,
  payload: GetByIdPayload
): Promise<ApiItemEnvelope<{ data: TransactionConfig }>> {
  const res = await adminAxiosInstance.post<ApiItemEnvelope<{ data: TransactionConfig }>>(
    `admin/transaction-configs/get-by-id`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
}

export async function addTransactionConfig(
  token: string,
  payload: AddTransactionConfigPayload
): Promise<ApiItemEnvelope<{ data: TransactionConfig }>> {
  const res = await adminAxiosInstance.post<ApiItemEnvelope<{ data: TransactionConfig }>>(
    `admin/transaction-configs/add`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
}

export async function editTransactionConfig(
  token: string,
  payload: EditTransactionConfigPayload
): Promise<ApiItemEnvelope<{ data: TransactionConfig }>> {
  const res = await adminAxiosInstance.post<ApiItemEnvelope<{ data: TransactionConfig }>>(
    `admin/transaction-configs/edit`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
}
