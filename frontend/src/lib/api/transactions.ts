// lib/api/admin/transaction.ts
import axios from "axios";
import axiosInstance from "@/utils/axios";

export type TransactionFilters = Partial<{
  page: number;
  limit: number;
  keyword: string;   // ✅ supported by backend
  type: number;
  status: number;    // ✅ supported by backend
  startDate: string;
  endDate: string;
}>;

export const fetchTransactions = async (token: string, body?: TransactionFilters) => {
  const res = await axiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}v1/users/transactions`,
    `/users/transactions`,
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
