import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface FetchAllTransactionPayload{
    userId: string | undefined,
    page: number | 0,
    pageSize: number | 0,
}

export const FetchAllTransactionHistoryApi = async(payload: FetchAllTransactionPayload, token: string): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>("/users/fetch-all-transactions-history",
        payload,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        }
    )

    return data
}