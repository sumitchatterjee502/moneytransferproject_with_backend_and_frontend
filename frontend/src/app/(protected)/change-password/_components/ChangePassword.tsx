"use client";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema } from "../_schemas/change-password.schema";
import toast from "react-hot-toast";
import { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { ChangePasswordApi } from "@/lib/api/changePasswordApi";

const ChangePassword = () => {
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });
    const [loading, setLoading] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const { data: session, status } = useSession();
    const router = useRouter();
    

    const {
        register,
        handleSubmit,
        formState: { errors, isValid },
    } = useForm({
        resolver: yupResolver(schema),
        mode: "onChange",
    });

    const onSubmit = async(data: any) => {
        setLoading(true);
        setApiError(null); // Clear previous API errors
        // Check if new password and confirm password match
        if (data.newPassword !== data.confirmPassword) {
            toast.error("New password and confirm password do not match.");
            setLoading(false);
            return;
        }
        try {
            const token = session?.user?.token as string; // Adjust if your token is in a different place
            const userId = session?.user?.userId;
            console.log("token", token);
            
            try {
                const payload ={
                    userId,
                    password: data.currentPassword,
                    newPassword: data.newPassword,
                }
                const response = await ChangePasswordApi(payload, token)
                const resData = response;
                if (resData?.error) {
                    const errorMessage = resData?.message || "Failed to reset password.";
                    setApiError(errorMessage);
                    toast.error(errorMessage);
                    setLoading(false);
                } else {
                    toast.success("Password changed successfully!");
                    router.push('/profile')
                }
            } catch (error: any) {
                setLoading(false);
                if (error?.response?.status === 401) {
                    router.push('/signin');
                } else {
                    const errorMessage = error?.response?.data?.message || "Failed to change password.";
                    setApiError(errorMessage);
                    toast.error(errorMessage);
                }
            }
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || "Failed to change password.";
            setApiError(errorMessage);
            toast.error(errorMessage);
            setLoading(false);
        }
    };

    const togglePasswordVisibility = (field: "current" | "new" | "confirm") => {
        setShowPasswords((prev) => ({
            ...prev,
            [field]: !prev[field],
        }));
    };

    return (
        <form id="loginForm" onSubmit={handleSubmit(onSubmit)}>
            <div className="mb-[10px] text-center mx-auto lg:max-w-[238px] md:max-w-[200px] sm:max-w-[180px] max-w-[150px]">
                <Image
                src="/images/logo.png"
                alt="Logo"
                width={825}
                height={600}
                className="w-full h-auto"
                />
            </div>
            <h2 className="font-semibold text-center text-[#000] lg:text-[25px] md:text-[22px] sm:text-[20px] text-[18px] mb-[20px]">
                Change Password
            </h2>
            <div className="mb-3">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                    Current Password
                    {errors.currentPassword && (
                        <p className="text-sm text-red-500 mt-1">{errors.currentPassword.message}</p>
                    )}
                    {apiError && (
                        <p className="text-sm text-red-500 mt-1">{apiError}</p>
                    )}
                </label>
                <div className="relative">
                    <input 
                        type={showPasswords.current ? "text" : "password"}
                        placeholder="Enter your password here"
                        id="current-password"
                        {...register("currentPassword", {
                            onChange: () => setApiError(null) // Clear API error when user types
                        })}    
                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]" 
                    />
                    <button 
                        type="button"
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#535353] cursor-pointer"
                        onClick={() => togglePasswordVisibility('current')}
                    >
                        {showPasswords.current ? (
                            <EyeIcon className="h-5 w-5" />
                        ) : (
                            <EyeSlashIcon className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>
            <div className="mb-3">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                    New Password
                    {errors.newPassword && (
                        <p className="text-sm text-red-500 mt-1">{errors.newPassword.message}</p>
                    )}
                </label>
                <div className="relative">
                    <input 
                        type={showPasswords.new ? "text" : "password"}
                        placeholder="Enter your password here"
                        id="newPassword"
                        {...register("newPassword")}    
                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]" 
                    />
                    <button 
                        type="button"
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#535353] cursor-pointer"
                        onClick={() => togglePasswordVisibility('new')}
                    >
                        {showPasswords.new ? (
                            <EyeIcon className="h-5 w-5" />
                        ) : (
                            <EyeSlashIcon className="h-5 w-5" />
                        )}
                    </button>
                </div>
            </div>
            <div className="mb-3">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                    Confirm Password
                    {errors.confirmPassword && (
                        <p className="text-sm text-red-500 mt-1">{errors.confirmPassword.message}</p>
                    )}
                </label>
                <div className="relative">
                    <input 
                        type={showPasswords.confirm ? "text" : "password"}
                        placeholder="Enter your password here"
                        id="confirmPassword"
                        {...register("confirmPassword")}    
                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]" 
                    />
                    <button 
                        type="button"
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#535353] cursor-pointer"
                        onClick={() => togglePasswordVisibility('confirm')}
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
                    disabled={!isValid}
                    className={`h-[45px] lg:h-[56px] lg:h-[50px] w-full  bg-[#6634B1] text-white text-[16px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#ee34b1] ${loading ? "cursor-not-allowed" : "cursor-pointer"}`}
                >
                     {loading ? (
                        <span className="flex items-center justify-center">
                        <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                        </svg>
                        Creating...
                        </span>
                    ) : (
                        "Reset Password"
                    )}
                   
                </button>
            </div>
        </form>
    );
};

export { ChangePassword }