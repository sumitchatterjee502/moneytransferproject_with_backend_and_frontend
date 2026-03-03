import axiosInstance from "@/utils/axios";
import {ApiResponse} from "@/utils/apiResponse"
export interface VerifyRegistrationOtpPayload{
    userId: string | undefined,
    otp:number
}

export const VerifyRegistrationOtpApi = async (paylod:VerifyRegistrationOtpPayload): Promise<ApiResponse> =>{
    const {data} = await axiosInstance.post<ApiResponse>("/auth/check-otp", paylod)
    return data;
}