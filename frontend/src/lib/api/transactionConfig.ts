// src/lib/api/transactionConfig.ts

import { axiosInstance } from "@/utils/axios"; // adjust path if needed

// Allowed transaction types from backend
export type TransactionType = "SEND_MONEY" | "AIRTIME" | "ELECTRICITY";

export interface TransactionConfigItem {
  id: number;
  transactionType: TransactionType;
  transactionFee: string;
  currency: string;
  minimumValue: string;
  maximumValue: string;
  minimumDenomination: string;
  approvedPaymentCardsLink: string | null;
  transactionReferencePrefix: string;
  priceList: Array<string> | string; // Can be array or JSON string like "[\"200\",\"600\",\"100\",\"400\"]"
  priceListZwg?: Array<string> | string; // ZWG price list - can be array or JSON string
  pricelistZwg?: Array<string> | string; // Alternative property name (lowercase)
  status: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionConfigApiResponse {
  error: boolean;
  message: string;
  responseData: TransactionConfigItem[];
}

/**
 * Fetch transaction config for a given transaction type
 * Endpoint: POST /users/transaction-config
 * Body: { transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY' }
 */
export const fetchTransactionConfig = async (
  transactionType: TransactionType,
  token?: string
): Promise<TransactionConfigApiResponse> => {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await axiosInstance.post<TransactionConfigApiResponse>(
    "/users/transaction-config",
    { transactionType },
    { headers }
  );

  return res.data;
};

/**
 * Convenience helper if you only care about the first config item.
 */
export const fetchSingleTransactionConfig = async (
  transactionType: TransactionType,
  token?: string
): Promise<TransactionConfigItem | null> => {
  const data = await fetchTransactionConfig(transactionType, token);
  return data.responseData?.[0] ?? null;
};

/* ------------------------------------------------------------------ */
/*      EXCHANGE RATE DETAILS                                         */
/* ------------------------------------------------------------------ */

/**
 * Request body for /users/exchange-rate-details
 * Example:
 * {
 *   "sourceCurrency": "USD",
 *   "targetCurrency": "ZWG"
 * }
 */
export interface ExchangeRateDetailsRequest {
  sourceCurrency: string;
  targetCurrency: string;
}

/**
 * Shape of the exchange-rate-details response.
 * If you know the exact structure, you can tighten this type.
 * For now we'll keep it generic so it doesn't block you.
 */
export interface ExchangeRateDetailsResponse {
  error?: boolean;
  message?: string;
  // backend-specific shape:
  data?: any;
  responseData?: any;
  [key: string]: any;
}

/**
 * Fetch exchange rate details for a given currency pair.
 * Endpoint: POST /users/exchange-rate-details
 */
export const fetchExchangeRateDetails = async (
  payload: ExchangeRateDetailsRequest,
  token?: string
): Promise<ExchangeRateDetailsResponse> => {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await axiosInstance.post<ExchangeRateDetailsResponse>(
    "/users/exchange-rate-details",
    payload,
    { headers }
  );

  return res.data;
};
