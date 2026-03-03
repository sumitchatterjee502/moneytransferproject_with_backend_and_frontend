import axios from "axios";
import axiosInstance from "@/utils/axios";


export async function calculateExchange(token: string, payload: any){
    try{
        const res = await axiosInstance.post(
          // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/calculate-exchange`,
          `/users/calculate-exchange`,
            payload,
           {
            headers : {
                Authorization: `Bearer ${token}`
            }
           }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function saveRecipient(payload:string, token: string){
    try{
        const res = await axiosInstance.post(
          // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/save-recipient`,
          "/users/save-recipient",
            payload,
            {
                headers:{
                    Authorization : `Bearer ${token}`,
                    'Content-Type': 'text/plain',
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function updateTranscation(token: string, payload:any){
    try{
        const res = await axiosInstance.post(
          // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/update-transction`,
          "/users/update-transction",
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        
    }catch(err){
        console.log(err)
    }
}
export async function listOfRecipient(token: string, payload:any){
     try{
        const res = await axiosInstance.post(
          // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/recent-paid`,
          "/users/recent-paid",
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}



export type ExchangeRateGraphV2 = { labels: string[]; values: number[] };
export type ExchangeRateGraphV1 = Array<{ date: string; exchangeRate: number }>;

export type ExchangeRateDetails = {
  error: boolean;
  message: string;
  responseData: Array<{
    id: number;
    parameter: string;
    value: string;
    description: string;
    createdAt: string;
    updatedAt: string;
  }>;
  data: {
    pair: string;              // "GBP/USD"
    currentRate: number;       // 1.7
    fallbackUsed: boolean;
    displayText?: string;      // "1 GBP = 1.7 USD"
    timestamp?: string;        // ISO
    graph: ExchangeRateGraphV2 | ExchangeRateGraphV1;
  };
};

export async function getExchangeRateDetails(token: string): Promise<ExchangeRateDetails> {
  // const url = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/exchange-rate-details`;
  const url = `/users/exchange-rate-details`;
  const res = await axiosInstance.post(
    url,
    {}, // empty JSON body
    { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
  );
  console.log("ExchangeRateDetails response:", res.data);
  return res.data;
}

// Optional: normalize both graph shapes to {labels, values}
export function normalizeGraph(
  graph: ExchangeRateGraphV2 | ExchangeRateGraphV1
): { labels: string[]; values: number[] } {
  if (Array.isArray(graph)) {
    const labels = graph.map(p =>
      new Date(p.date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    );
    const values = graph.map(p => p.exchangeRate);
    return { labels, values };
  }
  return { labels: graph.labels ?? [], values: graph.values ?? [] };
}



export async function getCities(token: string) {
  // const url = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/cities`;
  const url = `/users/cities`;
  const res = await axiosInstance.post(
    url,
    {}, // empty JSON
    { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
  );
  return res.data; // { error, message, responseData: [{id,name,countryCode,...}, ...] }
}

// --- Purposes ---------------------------------------------------------------
export type Purpose = {
  id: number;
  name: string;          // e.g., "Fund Transfer"
  description: string;   // e.g., "Money sent for family support"
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PurposesResponse = {
  error: boolean;
  message: string;
  responseData: Purpose[];
};

export async function getPurposes(token: string): Promise<PurposesResponse> {
  // const url = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/purposes`;
  const url = `/users/purposes`;
  const res = await axiosInstance.post(
    url,
    {}, // empty JSON body
    { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
  );
  return res.data;
}

