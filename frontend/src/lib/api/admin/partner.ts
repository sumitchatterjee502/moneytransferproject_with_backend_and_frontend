import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type Partner = {
  id: number;
  title: string;
  logo: string;
  connectedWith: number;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
  }
};

export type PartnerResponse = {
  data: Partner[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
  message: string;
};

// ✅ for create/edit payloads
export type CreatePartnerPayload = {
  title: string;
  connectedWith: number;
  logo?: File | string; // optional (file upload or backend path)
};

export type UpdatePartnerPayload = {
  id: number;                 // path param
  title: string;
  connectedWith: number;
  logo?: File | string;       // optional
};

/** Fetch partners list (POST) */
export async function fetchPartners(token?: string, payload: any = {}): Promise<PartnerResponse> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://sendbe.dapl.live:7009";
    const res = await adminAxiosInstance.post(
      // `${baseURL}/api/admin/partners`
      `admin/partners`
      , payload, {
      headers: {
        Authorization: token ? `Bearer ${token}` : "",
        "Content-Type": "application/json",
      },
    });
    return res.data as PartnerResponse;
  } catch (error: any) {
    console.error("Error fetching partners:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Failed to fetch partners");
  }
}

/** Create a new partner (POST /admin/partner/create) */
export async function createPartner(
  token: string,
  payload: CreatePartnerPayload
): Promise<{ message: string; data?: Partner }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://sendbe.dapl.live:7009";

    let data: FormData | Record<string, any>;
    let headers: Record<string, string>;

    if (payload.logo instanceof File) {
      data = new FormData();
      data.append("title", payload.title);
      data.append("connectedWith", String(payload.connectedWith));
      data.append("logo", payload.logo);
      headers = { Authorization: `Bearer ${token}` };
    } else {
      data = {
        title: payload.title,
        connectedWith: payload.connectedWith,
        logo: payload.logo ?? "",
      };
      headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    }

    const res = await adminAxiosInstance.post(
      // `${baseURL}/api/admin/partner/create`,
      `admin/partner/create`,
       data, { headers });
    return res.data as { message: string; data?: Partner };
  } catch (error: any) {
    console.error("Error creating partner:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Failed to create partner");
  }
}

/** Update partner (PUT /admin/partner/update/:id) */
export async function updatePartner(
  token: string,
  payload: UpdatePartnerPayload
): Promise<{ message: string; data?: Partner }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://sendbe.dapl.live:7009";

    let data: FormData | Record<string, any>;
    let headers: Record<string, string>;

    if (payload.logo instanceof File) {
      data = new FormData();
      data.append("title", payload.title);
      data.append("connectedWith", String(payload.connectedWith));
      data.append("logo", payload.logo);
      headers = { Authorization: `Bearer ${token}` };
    } else {
      // Title + connectedWith are required; logo string is optional
      data = {
        title: payload.title,
        connectedWith: payload.connectedWith,
        ...(payload.logo ? { logo: payload.logo } : {}),
      };
      headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    }

    const res = await adminAxiosInstance.put(
      // `${baseURL}/api/admin/partner/update/${payload.id}`,
      `admin/partner/update/${payload.id}`,
      data,
      { headers }
    );
    return res.data as { message: string; data?: Partner };
  } catch (error: any) {
    console.error("Error updating partner:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Failed to update partner");
  }
}

/** Delete partner (DELETE /admin/partner/delete/:id) */
export async function deletePartner(
  token: string,
  id: number
): Promise<{ message: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://sendbe.dapl.live:7009";
    const res = await adminAxiosInstance.delete(
      // `${baseURL}/api/admin/partner/delete/${id}`,
      `admin/partner/delete/${id}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return res.data as { message: string };
  } catch (error: any) {
    console.error("Error deleting partner:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Failed to delete partner");
  }
}

export type PartnerByIdResponse = {
    partner: Partner;
    message: string;
  };
  
  /** Get one partner by id (GET /api/admin/partner/:id) */
  export async function fetchPartnerById(
    id: number | string,
    token?: string
  ): Promise<PartnerByIdResponse> {
    try {
      const baseURL =
        process.env.NEXT_PUBLIC_API_URL || "http://sendbe.dapl.live:7009";
  
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
  
      const res = await adminAxiosInstance.get(
        // `${baseURL}/api/admin/partner/${id}`,
        `admin/partner/${id}`,
         {
        headers,
      });
      return res.data as PartnerByIdResponse;
    } catch (error: any) {
      console.error("Error fetching partner by id:", error.response?.data || error.message);
      throw new Error(error.response?.data?.message || "Failed to fetch partner");
    }
  }
