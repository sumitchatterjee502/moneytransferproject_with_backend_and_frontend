"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema } from "../reset-password/_schemas/reset.schema";
import { toast } from "react-hot-toast";
import { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import LoginHeader from "./LoginHeader";
import axiosInstance from "@/utils/axios";
import { useAppSelector, useAppDispatch } from "@/lib/store/hooks";

interface ResetPasswordForm {
  password: string;
  cnfpassword: string;
}

interface ResetPayload {
  userId: string;
  otp: number;
  newPassword: string;
}

interface LinkVerifyResponse {
  error?: boolean;
  message?: string;
  responseData?: { userId: string; otp: number }[];
}

interface ResetPasswordResponse {
  error?: boolean;
  message?: string;
}

const ResetPassword = () => {
  const router = useRouter();
  useAppDispatch(); // Not used, but kept for future extensibility

  //const userId = useAppSelector(state => state.auth.emailData?.userId);
  let userId = useAppSelector((state) => state.auth.user?.id);
  if (!userId && typeof window !== "undefined") {
    userId = sessionStorage.getItem("Sid") || undefined;
  }

  let otp = useAppSelector(state => state.auth.emailData?.otp);
  if (!otp && typeof window !== "undefined") {
    const sdata = sessionStorage.getItem("Sdata");
    otp = sdata ? Number(sdata) : undefined;
  }

  const [showPasswords, setShowPasswords] = useState<{ password: boolean; confirm: boolean }>({
    password: false,
    confirm: false,
  });
  const [loading, setLoading] = useState(false);

  const searchParams = useSearchParams();
  const token = searchParams.get("verify");

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ResetPasswordForm>({
    resolver: yupResolver(schema),
    mode: "onChange",
  });

  const resetPasswordApi = async (payload: ResetPayload) => {
    setLoading(true);
    try {
      const res = await axiosInstance.post<ResetPasswordResponse>('/auth/reset-password', payload);
      const resData = res.data;
      if (resData?.error) {
        toast.error(resData?.message || "Failed to reset password.");
        setLoading(false);
      } else {
        toast.success(resData?.message || "Password reset successful.");
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("Sid");
          sessionStorage.removeItem("Sdata");
        }
        router.push("/signin");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "An error occurred while resetting the password.");
    } 
  };

  const onSubmit: SubmitHandler<ResetPasswordForm> = async (data) => {
    setLoading(true);
    try {
      if (token) {
        const response = await axiosInstance.post<LinkVerifyResponse>('/auth/link-verify', { token });
        const result = response.data;
        if (result?.error) {
          toast.error(result?.message || "Failed to reset password.");
        } else if (result.responseData && result.responseData[0]) {
          const { userId, otp } = result.responseData[0];
          await resetPasswordApi({
            userId,
            otp,
            newPassword: data.password,
          });
        } else {
          toast.error("Invalid response from server.");
        }
      } else if (userId && otp !== undefined) {
        await resetPasswordApi({
          userId: userId,
          otp: otp,
          newPassword: data.password,
        });
      } else {
        toast.error("An error occurred while resetting the password.");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "An error occurred while resetting the password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <LoginHeader />
      <h2 className="font-semibold text-center text-[#000] lg:text-[25px] md:text-[22px] sm:text-[20px] text-[18px]">
        Forgot Password?
      </h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-3">
          <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
            Password
            {errors.password && (
              <p className="text-sm text-red-500 mt-1">
                {errors.password.message as string}
              </p>
            )}
          </label>
          <div className="relative">
            <input
              type={showPasswords.password ? "text" : "password"}
              {...register("password")}
              placeholder="Enter your password here"
              className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
            />
            <button
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#535353] cursor-pointer bg-transparent border-none p-0"
              onClick={() => setShowPasswords(prev => ({ ...prev, password: !prev.password }))}
              tabIndex={-1}
              aria-label={showPasswords.password ? "Hide password" : "Show password"}
            >
              {showPasswords.password ? (
                <EyeIcon className="h-5 w-5" />
              ) : (
                <EyeSlashIcon className="h-5 w-5" />
              )}
              
            </button>
          </div>
        </div>
        <div className="mb-3">
          <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
            Verify Password
            {errors.cnfpassword && (
              <p className="text-sm text-red-500 mt-1">
                {errors.cnfpassword.message as string}
              </p>
            )}
          </label>
          <div className="relative">
            <input
              type={showPasswords.confirm ? "text" : "password"}
              {...register("cnfpassword")}
              placeholder="Enter your password here"
              className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
            />
            <button
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#535353] cursor-pointer bg-transparent border-none p-0"
              onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
              tabIndex={-1}
              aria-label={showPasswords.confirm ? "Hide password" : "Show password"}
            >
              {showPasswords.confirm ? (
                <EyeIcon className="h-5 w-5" />
              ) : (
                <EyeSlashIcon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px]  justify-center mt-[25px]">
          <button
            type="submit"
            className={`h-[45px] lg:h-[56px] lg:h-[50px] w-full  bg-[#6634B1] text-white text-[16px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#ee34b1] disabled:bg-gray-400 ${loading ? "cursor-not-allowed" : "cursor-pointer"}`}
            disabled={loading || !isValid}
          >
            {loading ? "Resetting Password..." : "Reset Password"}
          </button>
        </div>
      </form>
    </>
  );
};

export { ResetPassword };