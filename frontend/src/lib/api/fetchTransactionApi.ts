import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface FetchTransactionPayload{
    transactionRef: string | undefined,
}

export const FetchTransactionHistoryApi = async(payload: FetchTransactionPayload, token: string): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>("/users/fetch-transactions",
        payload,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        }
    )

    return data
}