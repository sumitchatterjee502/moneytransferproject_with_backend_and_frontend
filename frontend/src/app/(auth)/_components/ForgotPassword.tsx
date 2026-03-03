"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema } from "../forgot-password/_schemas/forgot.schema";
import { toast } from "react-hot-toast";
import LoginHeader from "./LoginHeader";
import axiosInstance from "@/utils/axios";
import { useAppDispatch } from "@/lib/store/hooks";
import { setUser } from "@/lib/store/slices/auth-slice";

const ForgotPassword = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [apiErrorMessage, setApiErrorMessage] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    mode: "onChange",
  });

  const onSubmit = async (data: any) => {
    setLoading(true);
    setApiErrorMessage(null); // Clear previous API errors
    try {
      const { data: result } = await axiosInstance.post("/auth/forget-password", {
        emailId: data.email,
      });
      
      if (result?.error) {
        const errorMsg = result?.message || "Failed to send email.";
        setApiErrorMessage(errorMsg);
        toast.error(errorMsg);
        setLoading(false);
      } else {
        toast.success(result?.message || "An email has been sent to your address");
        const userId = result?.responseData?.[0]?.userId;
        if (userId) {
          // Store userId in sessionStorage for session persistence
          if (typeof window !== "undefined") {
            sessionStorage.setItem("Sid", userId);
            //dispatch(setUser({ id: userId }));
            router.push("/verify-email-otp");
          }

        }
      }
    } catch (err: any) {
      console.log(err);
      const errorMsg = err?.response?.data?.message || "An error occurred.";
      setApiErrorMessage(errorMsg);
      toast.error(errorMsg);
      setLoading(false);
    } 
  };

  return (
    <>
      <LoginHeader />
      <h2 className="font-semibold text-center text-[#000] lg:text-[25px] md:text-[22px] sm:text-[20px] text-[18px]">
        Forgot Password?
      </h2>
      <p className="font-semibold text-center text-[#535353] lg:mb-[25px] mb-[20px] lg:text-[18px] sm:text-[16px] text-[14px]">
        Enter your email to reset the password
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="mb-3">
          <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
            Email
          </label>
          <input
            type="email"
            {...register("email", { 
              required: "Email is required",
              onChange: () => setApiErrorMessage(null) // Clear API error when user types
            })}
            placeholder="Enter your email here"
            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
          />
          {(errors.email || apiErrorMessage) && (
            <p className="text-sm text-red-500 mt-1">
              {errors.email?.message || apiErrorMessage}
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px] justify-center">
          <button
            type="submit"
            className={`h-[45px] lg:h-[56px] w-full bg-[#6634B1] text-white text-[16px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#ee34b1] ${loading ? "cursor-not-allowed" : "cursor-pointer"}`}
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg
                  className="animate-spin h-5 w-5 mr-2 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  ></path>
                </svg>
                Sending Email..
              </span>
            ) : (
              "Reset Password"
            )}
          </button>
        </div>
      </form>
    </>
  );
};

export { ForgotPassword };