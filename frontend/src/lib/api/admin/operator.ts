// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";


export type OperatorFilters = Partial<{
  page: number;
  limit: number;
  keyword: string;
  status: number; // 1 = Active, 0 = Inactive
}>;

export type CreateOperatorPayload = {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  countryCode: string; // e.g. "+91"
};

type ApiResponse<T = any> = {
  error: boolean;
  message: string;
  responseData?: T;
};

/** POST /api/admin/operators */
export const fetchOperators = async (token: string, body?: OperatorFilters) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/operators`,
    `admin/operators`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data as ApiResponse<{
    total: number;
    page: number;
    perPage: number;
    operators: Array<any>;
  }>;
};

/** POST /api/admin/operator/create-operator */
export const createOperator = async (
  token: string,
  payload: CreateOperatorPayload
) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/operator/create-operator`,
    `admin/operator/create-operator`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return res.data as ApiResponse<any>;
};


// types
export type DeletePayload = {
  operatorId: string;
};

// API helper
export const deleteOperator = async (token: string, payload: DeletePayload) => {
  const res = await adminAxiosInstance.delete(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/operator/delete-operator`,
    `admin/operator/delete-operator`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      data: payload, 
    }
  );

  return res.data;
};


export const exportAllOperator = async (token:any) =>{
  console.log(token)
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/operators/export`,
    `admin/operators/export`,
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







