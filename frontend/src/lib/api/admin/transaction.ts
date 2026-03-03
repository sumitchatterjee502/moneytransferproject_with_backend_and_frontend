// lib/api/admin/transaction.ts
// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type TransactionFilters = Partial<{
  page: number;
  limit: number;
  keyword: string;   // ✅ supported by backend
  type: number;
  status: number;    // ✅ supported by backend
  startDate: string;
  endDate: string;
}>;


export type sendMoneyUpdateNotes = Partial<{
  txnId:string;
  notes:string
}>;


export type transactionUpdateNotes = Partial<{
  transactionId:number;
  notes:string
}>;


export const fetchTransactions = async (token: string, body?: TransactionFilters) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transactions`,
    `admin/transactions`,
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

export async function statusHandle(token: string, payload:any){
  try{
    const res = await adminAxiosInstance.post(
      // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transaction/update-status`,
      `admin/transaction/update-status`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )
    console.log(res)
    return res.data.data
  }catch(err){
    console.log(err)
  }
}



export const fetchSendMoney = async (token: string, body?: TransactionFilters) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/sendmoney/transactions`,
    `admin/sendmoney/transactions`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  console.log("transaction res", res);
  return res.data;
};






export const sendMoneyUpdateNotes = async (token: string, body?: sendMoneyUpdateNotes) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/sendmoney/add-update-notes`,
    `admin/sendmoney/add-update-notes`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  console.log("transaction res", res);
  return res.data;
};


export const transactionUpdateNotes = async (token: string, body?: transactionUpdateNotes) => {
  const res = await adminAxiosInstance.post(
    // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transactions/add-update-notes`,
    `admin/transactions/add-update-notes`,
    body,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
  console.log("transaction res", res);
  return res.data;
};

// ---- Types & constants ----
type Recipient = {
  id: number;
  firstName: string;
  lastName: string;
  mobile: string;
  city: string;
};

type Sender = {
  userId: string;
  username: string;
  email: string;
  mobile: string;
};

export type SendMoneyTransaction = {
  id: number;
  notes: string;
  txnId: string;
  senderId: string;
  recipientId: number;
  sendAmount: number;
  sendAmountCurrency: string;
  receivedAmount: number;
  receivedAmountCurrency: string;
  fee: number;
  exchangeRate: number;
  totalPayable: number;
  status: "PAYMENT_CONFIRMED" | "PENDING_PAYMENT" | "CANCELLED";
  purposeOfTransfer: string;
  payment_gateway_status: number;
  payment_fullfillment_status: number;
  createdAt: string;
  updatedAt: string;
  sender: Sender;
  recipient: Recipient;
};

// keep the existing type
export type StatusOption = { value: SendMoneyTransaction["status"]; label: string };

// ⬇️ make sure it's exported
export const statusOptions: StatusOption[] = [
  { value: "PAYMENT_CONFIRMED", label: "Payment Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CANCELLED", label: "Cancelled" },
];

export type FetchNotesPayload = {
  transactionId: string | number;
  // add more literals here as your backend grows
  transactionType: "TOPUP" | "SEND_MONEY" | "AIRTIME_ELECTRICITY" | string;
};

export type TransactionNote = {
  id: number;
  note: string;
  addedByUserId: string;
  addedByUsername: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type FetchNotesApiResponse = {
  error: boolean;
  message: string;
  responseData: { notes: TransactionNote[] };
};

/**
 * Fetch notes for a transaction.
 * Backend: POST admin/transactions/notes
 * Payload:
 *   { transactionId: "335", transactionType: "AIRTIME_ELECTRICITY" }
 */
export const fetchTransactionNotes = async (
  token: string,
  payload: FetchNotesPayload
): Promise<TransactionNote[]> => {
  const res = await adminAxiosInstance.post<FetchNotesApiResponse>(
    // absolute works too if you prefer:
    // "https://sendbe.dapl.live/api/admin/transactions/notes",
    `admin/transactions/notes`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  return res.data?.responseData?.notes ?? [];
};
