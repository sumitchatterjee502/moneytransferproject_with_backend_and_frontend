"use client";

import { useRef, useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import LoginHeader from "./LoginHeader";
import { EyeIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/lib/store/hooks";
import { VerifyRegistrationOtpApi } from "@/lib/api/verifyRegistrationOtp";
import { UserRegistraionResendOtp } from "@/lib/api/userRegistrationResendOtp";

const VerifyOtp = () => {
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
    const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
    const [error, setError] = useState<string>("");
    const [timer, setTimer] = useState<number>(30);
    const [submitButtonActive, setSubmitButtonActive] = useState<boolean>(false);
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [isResendDisabled, setIsResendDisabled] = useState<boolean>(true);
    const userId = useAppSelector(state => state.auth.user?.id);

    useEffect(() => {
        let countdown: NodeJS.Timeout | undefined;
        if (isResendDisabled && timer > 0) {
            countdown = setInterval(() => {
                setTimer((prev) => prev - 1);
            }, 1000);
        }
        if (timer === 0) {
            setIsResendDisabled(false);
        }
        return () => {
            if (countdown) clearInterval(countdown);
        };
    }, [timer, isResendDisabled]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const value = e.target.value;
        if (!/^[0-9]?$/.test(value)) return;

        const updatedOtp = [...otp];
        updatedOtp[index] = value;
        setOtp(updatedOtp);

        if (value && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }

        const joinedOtp = updatedOtp.join("");
        if (joinedOtp.length === 6 && updatedOtp.every((d) => d !== "")) {
            setSubmitButtonActive(true);
        } else {
            setSubmitButtonActive(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputsRef.current[index - 1]?.focus();
        }
    };

    const handleResend = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (isResendDisabled || resendLoading) return;
        setResendLoading(true);
        try {
            const res = await UserRegistraionResendOtp({ userId: userId });
            const data = res;
            if (data?.error) {
                const msg = data?.message || "Failed to resend OTP";
                setError(msg);
                toast.error(msg);
            } else {
                setTimer(30);
                setIsResendDisabled(true);
                setOtp(Array(6).fill(""));
                setSubmitButtonActive(false);
                toast.success("OTP resent successfully!");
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
        if (!submitButtonActive || loading) return;
        setLoading(true);
        setError("");
        try {
            const code = otp.join("");
            const payload = {
                userId: userId,
                otp: Number(code)
            };
            const res = await VerifyRegistrationOtpApi(payload);
            const data = res;
            if (data?.error) {
                const msg = data?.message || "OTP verification failed";
                setError(msg);
                setLoading(false);
                setSubmitButtonActive(false);
                toast.error(msg);
            } else {
                toast.success(data?.message);
                router.push("/signin");
            }
        } catch (err: any) {
            console.log(err);
            
            const msg = err?.response?.data?.message || "OTP verification failed";
            setError(msg);
            toast.error(msg);
            setLoading(false);
            setSubmitButtonActive(false);
        }
    };

    return (
        <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
            <LoginHeader/>
            <p className="font-normal text-center text-[#535353] lg:mb-[25px]  mb-[20px] lg:text-[16px] sm:text-[15px] text-[14px] md:leading-[26px] leading-[20px]">
                Verification Code has been sent to your email address.
            </p>
            {error && (
                <div className="text-sm text-center text-red-500">{error}</div>
            )}

            <div className="mb-3 flex flex-row items-center md:gap-[10px] gap-[5px] justify-center">
                {[...Array(6)].map((_, i) => (
                    <input
                        key={i}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        className="lg:w-[50px] sm:w-[40px] w-[40px] lg:p-[10px] p-[5px] border border-[#B2B2B2] md:rounded-[10px] rounded-[5px] focus:outline-none lg:h-[50px] sm:h-[40px] h-[40px] lg:text-[18px] text-[16px] text-center"
                        ref={(el) => {
                            inputsRef.current[i] = el;
                        }}
                        onChange={(e) => handleChange(e, i)}
                        onKeyDown={(e) => handleKeyDown(e, i)}
                        value={otp[i]}
                        autoComplete="one-time-code"
                    />
                ))}
            </div>

            <div className="mb-[30px]">
                <p className="md:text-[16px] text-[14px] font-normal text-[#FF0000] flex gap-[10px] justify-center">
                    <span className="text-[#000000]">
                        <EyeIcon className="fa-regular fa-clock md:text-[20px] text-[14px]"/>
                    </span>
                    {isResendDisabled 
                        ? `Resend Code available in ${timer} seconds`
                        : 'You can resend the code now'}
                </p>
            </div>

            <div className="flex flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px]  justify-center">
                <button
                    type="submit"
                    className={`h-[45px] lg:h-[56px] min-w-[125px] w-[50%] sm:w-auto text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out leading-[16px] cursor-pointer ${
                        (!submitButtonActive || loading)
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-[#6634B1] hover:bg-[#ee34b1]'
                    }`}
                    disabled={!submitButtonActive || loading}
                >
                    {loading ? (
                        <span className="flex items-center justify-center">
                            <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                            </svg>
                            Verifying...
                        </span>
                    ) : (
                        'Submit'
                    )}
                </button>
                <button
                    type="button"
                    onClick={handleResend}
                    className={`h-[45px] lg:h-[56px] min-w-[125px] w-[50%] sm:w-auto text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out leading-[16px] cursor-pointer ${
                        (isResendDisabled || resendLoading)
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-[#6634B1] hover:bg-[#ee34b1]'
                    }`}
                    disabled={isResendDisabled || resendLoading}
                >
                    {resendLoading ? (
                        <span className="flex items-center justify-center">
                            <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                            </svg>
                            Processing...
                        </span>
                    ) : (
                        'Resend Code'
                    )}
                </button>
            </div>
        </form>
    );
};

export { VerifyOtp };