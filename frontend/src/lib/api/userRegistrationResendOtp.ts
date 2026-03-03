import axiosInstance from "@/utils/axios";
import { ApiResponse } from "@/utils/apiResponse";

export interface UserRegistrationResendOtpPayload{
    userId : string | undefined
}

export const UserRegistraionResendOtp = async(payload:UserRegistrationResendOtpPayload): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>("/auth/resend-otp", payload)
    return data
}