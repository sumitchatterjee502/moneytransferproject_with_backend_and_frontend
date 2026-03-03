// src/lib/api/dashboard.ts  (rename from admin/dashboad.ts to avoid the typo)
import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export interface DashboardStats {
  totalUsers: number;
  totalOperators: number;
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
}
export interface DashboardResponse {
  error: boolean;
  message: string;
  responseData: DashboardStats;
}

type Role = "ADMIN" | "OPERATOR" | "USER";

const BASE = (process.env.NEXT_PUBLIC_ADMIN_API_URL || "https://sendbe.dapl.live/api/")
  .replace(/\/?$/, "/");

export const fetchDashboardStats = async (
  token: string,
  role: Role
): Promise<DashboardResponse> => {
  // adjust paths to match your backend
  const path =
    role === "ADMIN"
      ? "admin/dashboard"
      : role === "OPERATOR"
      ? "admin/dashboard"
      : "user/dashboard";

  try {
    const { data } = await adminAxiosInstance.post<DashboardResponse>(
      // `${BASE}${path}`,
      `${path}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Failed to fetch dashboard stats";
    throw new Error(msg);
  }
};
