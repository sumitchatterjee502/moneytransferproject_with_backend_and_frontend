// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type CreateExchangePayload = {
  sourceCurrency: string;
  targetCurrency: string;
  rate: number;
  startDate: string;
  description: string;
};

export type exchangeRateFilters = Partial<{
  sourceCurrency: string;
  targetCurrency: string;
  page: number;
  limit: number;
  includeHistory: boolean;
}>;



export type exchangeRateHistoryFilters = Partial<{
  source: string,
  target: string,
  page: number,
  limit: number
}>;

export const fetchExchangeRateList = async (
  token: string,
  body?: exchangeRateFilters
) => {
  const res = await adminAxiosInstance.post(
    `admin/exchange-rates/list`,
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


export const fetchExchangeRateHistoryList = async (
  token: string,
  body?: exchangeRateHistoryFilters
) => {
  const res = await adminAxiosInstance.post(
    `admin/exchange-rates/history`,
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

export async function exchangeCreate(
  payload: CreateExchangePayload,
  token: string
) {
  try {
    const res = await adminAxiosInstance.post(
      `admin/exchange-rates/create`,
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
