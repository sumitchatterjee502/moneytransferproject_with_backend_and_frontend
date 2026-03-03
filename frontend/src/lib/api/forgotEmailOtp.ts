import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface ForgotEmailOtpPayload{
    userId: string | undefined,
    otp:number
}

export const ForgotEmailOtpVerifyApi = async(payload:ForgotEmailOtpPayload): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>('/auth/forgot-email-otp-verify', payload)
    return data
}