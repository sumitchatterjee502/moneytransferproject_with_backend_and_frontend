import axios from "axios";
import axiosInstance from "@/utils/axios";

export const validateElectricity = async (
  token: string,
  payload: string
) => {
  try {
    const response = await axiosInstance.post(
      // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/validate-electricity`,
      `/users/validate-electricity`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'text/plain',
        },
      }
    );

    return response.data;
  } catch (error: any) {
    console.error("Error validating electricity:", error?.response?.data || error.message);
    throw error;
  }
};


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
  transactionRef?: string;
}

const base =
  (process.env.NEXT_PUBLIC_DEV_ENVIRONMENT || process.env.NEXT_PUBLIC_API_URL || "")
    .replace(/\/+$/, ""); // trim trailing slash

if (!base) {
  // fail early to avoid silent 404s
  throw new Error("Base URL not set. Define NEXT_PUBLIC_DEV_ENVIRONMENT or NEXT_PUBLIC_API_URL");
}

export const createAirtimeTransaction = async (
  token: string,
  payload: string
): Promise<CreateAirtimeTransactionResponse> => {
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

export interface FetchTransactionsResponse {
  error: boolean;
  message: string;
  responseData?: any;
}



export const fetchTransactions = async (
  token: string,
  transactionRef: string
): Promise<FetchTransactionsResponse> => {
  // const url = `${base}/api/v1/users/fetch-transactions`;
  const url = `/users/fetch-transactions`;
  const { data } = await axiosInstance.post<FetchTransactionsResponse>(
    url,
    { transactionRef },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  return data;
};