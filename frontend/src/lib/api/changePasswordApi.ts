import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface ChangePasswordPayload{
    userId : string | undefined,
    password: string | null,
    newPassword: string | null,
}

export const ChangePasswordApi = async(payload:ChangePasswordPayload, token:string): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>('/users/change-password',
        payload,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    )
    return data
}