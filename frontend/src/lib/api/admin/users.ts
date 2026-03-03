// lib/api/admin/users.ts
import axios, { AxiosRequestConfig } from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type AdminUserFilters = Partial<{
  status: number;
  keyword: string;
  page: number;
  limit: number;
  startDate?: string;  
  endDate?: string;    
}>;

export const fetchAdminUsers = async (token: string, body?: AdminUserFilters) => {
  const config: AxiosRequestConfig = {
    method: "post",
    url: `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/users`,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    ...(body ? { data: body } : {}), // ⬅️ omit data entirely for the first fetch
  };

  const res = await axios.request(config);
  return res.data;
};




export type UpdateUserPayload = {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  countryCode: string; // e.g. "+91"
};

/**
 * PUT /api/admin/update-user/:userId
 * Example userId: "u-65401"
 */
export const updateAdminUser = async (
  token: string,
  userId: string,
  payload: UpdateUserPayload
) => {
  const res = await adminAxiosInstance.put(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/update-user/${userId}`,
    `admin/update-user/${userId}`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
};

/**
 * DELETE /api/admin/delete-user
 * Body: { userId: string }
 * Note: axios DELETE uses `data` to send a body.
 */
export const deleteAdminUser = async (token: string, userId: string) => {
  const res = await adminAxiosInstance.delete(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/delete-user`,
    `admin/delete-user`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      data: { userId },
    }
  );
  return res.data;
};

export type UserStatusPayload = {
  userId: string;
  isuseractive: 0 | 1; // 1 = Active, 0 = Inactive
};

/**
 * POST /api/admin/user/status
 * Body: { userId: "u-65401", isuseractive: 1 }
 */
export const setAdminUserStatus = async (
  token: string,
  { userId, isuseractive }: UserStatusPayload
) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/user/status`,
    `admin/user/status`,
    { userId, isuseractive },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data;
};

export const exportAllCustomer = async (token:any) =>{
  console.log(token)
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/users/export`,
    `admin/users/export`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )
  console.log(res)
  return res.data
}