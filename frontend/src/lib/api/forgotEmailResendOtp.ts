import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface ForgotEmailResendOtpPayload{
    userId : string | undefined
}

export const ForgotEmailResendOtpApi = async(payload:ForgotEmailResendOtpPayload): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>("/auth/forgot-email-resend-otp", payload)
    return data
}