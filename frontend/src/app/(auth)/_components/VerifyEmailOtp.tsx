"use client";

import React, { useRef, useState, useEffect, ChangeEvent, KeyboardEvent } from "react";
import { toast } from "react-hot-toast";
import LoginHeader from "./LoginHeader";
import { EyeIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/lib/store/hooks";
import axiosInstance from "@/utils/axios";
import { setEmailData } from "@/lib/store/slices/auth-slice";
import { ForgotEmailOtpVerifyApi } from "@/lib/api/forgotEmailOtp";
import { ForgotEmailResendOtpApi } from "@/lib/api/forgotEmailResendOtp";

const OTP_LENGTH = 6;

const VerifyEmailOtp: React.FC = () => {
    const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
    const [error, setError] = useState<string>("");
    const [timer, setTimer] = useState<number>(30);
    // const [loading, setLoading] = useState<boolean>(false);
    const [submitLoading, setSubmitLoading] = useState<boolean>(false);
    const [resendLoading, setResendLoading] = useState<boolean>(false);

    const [isResendDisabled, setIsResendDisabled] = useState<boolean>(true);
    const [submitButtonActive, setSubmitButtonActive] = useState<boolean>(false);
    const router = useRouter();
    const dispatch = useAppDispatch();
    // Try to get userId from Redux slice, else fallback to sessionStorage
    let userId = useAppSelector((state) => state.auth.user?.id);
    if (!userId && typeof window !== "undefined") {
        userId = sessionStorage.getItem("Sid") || undefined;
    }

    useEffect(() => {
        if (!isResendDisabled) return;
        if (timer === 0) {
            setIsResendDisabled(false);
            return;
        }
        const countdown = setInterval(() => setTimer((prev) => prev - 1), 1000);
        return () => clearInterval(countdown);
    }, [timer, isResendDisabled]);

    const handleChange = (e: ChangeEvent<HTMLInputElement>, idx: number) => {
        const value = e.target.value;
        if (!/^\d?$/.test(value)) return;
        const updatedOtp = [...otp];
        updatedOtp[idx] = value;
        setOtp(updatedOtp);

        if (value && idx < OTP_LENGTH - 1) {
            inputsRef.current[idx + 1]?.focus();
        }

        const joinedOtp = updatedOtp.join("");
        if (joinedOtp.length === OTP_LENGTH && updatedOtp.every((d) => d !== "")) {
            setSubmitButtonActive(true);
        } else {
            setSubmitButtonActive(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, idx: number) => {
        if (e.key === "Backspace" && !otp[idx] && idx > 0) {
            inputsRef.current[idx - 1]?.focus();
        }
    };

    const handleResend = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (isResendDisabled || resendLoading) return;
    
        setResendLoading(true);
        try {
            
            const res = await ForgotEmailResendOtpApi({ userId: userId })
            const data = res;
    
            if (data?.error) {
                const msg = data?.message || "Failed to resend OTP";
                setError(msg);
                toast.error(msg);
            } else {
                setTimer(30);
                setIsResendDisabled(true);
                setOtp(Array(OTP_LENGTH).fill(""));
                setSubmitButtonActive(false);
                toast.success(data?.message || "OTP resent successfully!");
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || "Failed to resend OTP";
            setError(msg);
            toast.error(msg);
        } finally {
            setResendLoading(false);
        }
    };
    

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!submitButtonActive || submitLoading) return;
    
        setSubmitLoading(true);
        setError("");
    
        try {
            const code = otp.join("");
            const payload = { userId: userId, otp: Number(code) };
            const res = await ForgotEmailOtpVerifyApi(payload)
            const data = res;
    
            console.log("test data", data);
            
            if (data?.error) {
                const msg = data?.message || "OTP verification failed";
                setError(msg);
                toast.error(msg);
                setSubmitButtonActive(false);
            } else if (data?.responseData) {
                dispatch(setEmailData({ userId: userId, otp: Number(code) }));
                if (typeof window !== "undefined") sessionStorage.setItem("Sdata", code);
                toast.success(data?.message);
                router.push("/reset-password");
            }
        } catch (err: any) {
            console.log("test error", err);
            const msg = err?.response?.data?.message || "OTP verification failed";
            setError(msg);
            toast.error(msg);
            setSubmitButtonActive(false);
        } finally {
            setSubmitLoading(false);
        }
    };
    

    return (
        <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
            <LoginHeader />
            <p className="font-normal text-center text-[#535353] lg:mb-[25px] mb-[20px] lg:text-[16px] sm:text-[15px] text-[14px] md:leading-[26px] leading-[20px]">
                Verification Code has been sent to your email address.
            </p>
            {error && (
                <div className="text-sm text-center text-red-500">{error}</div>
            )}

            <div className="mb-3 flex flex-row items-center md:gap-[10px] gap-[5px] justify-center">
                {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                    <input
                        key={i}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        className="lg:w-[50px] sm:w-[40px] w-[40px] lg:p-[10px] p-[5px] border border-[#B2B2B2] md:rounded-[10px] rounded-[5px] focus:outline-none lg:h-[50px] sm:h-[40px] h-[40px] lg:text-[18px] text-[16px] text-center"
                        ref={el => {
                            inputsRef.current[i] = el;
                        }}
                        onChange={e => handleChange(e, i)}
                        onKeyDown={e => handleKeyDown(e, i)}
                        value={otp[i]}
                        autoComplete="one-time-code"
                        aria-label={`OTP digit ${i + 1}`}
                    />
                ))}
            </div>

            <div className="mb-[30px]">
                <p className="md:text-[16px] text-[14px] font-normal text-[#FF0000] flex gap-[10px] justify-center">
                    <span className="text-[#000000]">
                        <EyeIcon className="fa-regular fa-clock md:text-[20px] text-[14px]" />
                    </span>
                    {isResendDisabled
                        ? `Resend Code available in ${timer} seconds`
                        : "You can resend the code now"}
                </p>
            </div>

            <div className="flex flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px] justify-center">
                <div className="flex justify-center gap-4 flex-wrap">
                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={!submitButtonActive || submitLoading}
                        className={`h-[45px] lg:h-[56px] min-w-[125px] text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out leading-[16px] ${!submitButtonActive || submitLoading
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-[#6634B1] hover:bg-[#ee34b1]'
                            }`}
                    >
                        {submitLoading ? "Verifying..." : "Submit"}
                    </button>


                    {/* Resend Code Button */}
                    <button
                        type="button"
                        disabled={isResendDisabled || resendLoading}
                        onClick={handleResend}
                        className={`h-[45px] lg:h-[56px] min-w-[125px] text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out leading-[16px] ${isResendDisabled || resendLoading
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-[#6634B1] hover:bg-[#ee34b1]'
                            }`}
                    >
                        {resendLoading ? "Processing..." : "Resend Code"}
                    </button>

                </div>

            </div>
        </form>
    );
};

export { VerifyEmailOtp };