// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type CreateTransactionPayload = {
    feeType: string,
    transactionType: string,
    feeValue: number,
    currency: string,
    minimumFee: number | null,
    maximumFee: number | null,
    description: string
};

export type transactionFeesFilters = Partial<{
  transactionType: string;
  feeType: string;
  isActive: boolean;
  page: number;
  limit: number;
  includeHistory: boolean;
}>;

export type transactionFeesHistoryFilters = Partial<{
  transactionType: string;
  feeType: string;
  isActive: boolean;
  page: number;
  limit: number;
}>;

export const fetchTransactionList = async (
  token: string,
  body?: transactionFeesFilters
) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transaction-fees/list`,
    `admin/transaction-fees/list`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  // console.log("transaction res", res);
  return res.data;
};

export const transactionFeesHistoryList = async (
  token: string,
  body?: transactionFeesHistoryFilters
) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transaction-fees/history`,
    `admin/transaction-fees/history`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  // console.log("transaction res", res);
  return res.data;
};

export async function transactionCreate(
  payload: CreateTransactionPayload,
  token: string
) {
  try {
    const res = await adminAxiosInstance.post(
      // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transaction-fees/create`,
      `admin/transaction-fees/create`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return res;
  } catch (err) {
    console.log(err);
  }
}
