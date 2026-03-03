// src/lib/api/airtimeApi.ts
import axios from "axios";
import axiosInstance from "@/utils/axios";

export interface CreateAirtimeTransactionPayload {
  userId: string;
  mno: string;                
  currency: string;           
  mobile: string;            
  countryCode: string;      
  amount: string;           
  meterNumber: number;       
}

export interface CreateAirtimeTransactionResponse {
  error: boolean;
  message: string;
  responseData?: any;
}

export const createAirtimeTransaction = async (
  token: string,
  payload: string
): Promise<CreateAirtimeTransactionResponse> => {
  const base = process.env.NEXT_PUBLIC_API_URL; 
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not set");

  // const url = `${base}/api/v1/users/create-airtime-transactions`;
  const url = `/users/create-airtime-transactions`;

  const { data } = await axiosInstance.post<CreateAirtimeTransactionResponse>(
    url,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain',
      },
    }
  );

  return data;
};
