// src/lib/api/bins.ts

import { adminAxiosInstance } from "@/utils/axios";
export interface CreateApprovedBinPayload {
    bin_number: number | string;
    bin_brand: string;
    status: number; // 0 or 1
  }
  
  // CREATE
  export const createApprovedBin = async (
    payload: CreateApprovedBinPayload,
    token: string
  ) => {
    try {
      const response = await adminAxiosInstance.post(
        "/admin/approved-bins",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      console.error("Error creating approved BIN:", error?.response || error);
      throw error?.response?.data || error;
    }
  };
// ---------- NEW TYPES FOR LIST API ----------

export interface FetchApprovedBinsParams {
  status?: number;   // 0/1 etc.
  page?: number;     // 1-based
  limit?: number;    // page size
  keyword?: string;  // search text (e.g. "visa")
}

export interface BinItem {
  id: number;
  bin_number: string;
  bin_brand: string;
  status: number;
  created_by: string;
  createdAt: string;
  updatedAt: string;
}

export interface FetchApprovedBinsResponse {
  error: boolean;
  message: string;
  responseData: {
    total: number;
    list: BinItem[];
    page: number;
    limit: number;
  };
}

// ---------- UPDATED LIST CALL ----------

// src/lib/api/bins.ts
export const fetchApprovedBins = async (
  params: FetchApprovedBinsParams = {},
  token: string
): Promise<FetchApprovedBinsResponse> => {
  const payload: any = {
    page: params.page ?? 1,
    limit: params.limit ?? 50,
    keyword: params.keyword ?? "",
  };

  // 👇 Only send status if explicitly provided
  if (typeof params.status === "number") {
    payload.status = params.status; // 1 = active, 0 = inactive
  }

  try {
    const response = await adminAxiosInstance.post<FetchApprovedBinsResponse>(
      "/admin/get-approved-bins",
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching approved BINs:", error?.response || error);
    throw error?.response?.data || error;
  }
};

  
  export const updateApprovedBin = async (
    id: number,
    payload: CreateApprovedBinPayload,
    token: string
  ) => {
    const res = await adminAxiosInstance.put(
      `/admin/approved-bins/${id}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return res.data;
  };

  export const deleteApprovedBin = async (id: number, token: string) => {
    try {
      const res = await adminAxiosInstance.delete(
        `/admin/approved-bins/${id}`,   // maps to DELETE /api/admin/approved-bins/:id
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return res.data;
    } catch (error: any) {
      console.error("Error deleting approved BIN:", error?.response || error);
      throw error?.response?.data || error;
    }
  };