"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from "next/navigation";
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { schema } from '../signin/_schemas/signin.schema';
import { toast } from "react-hot-toast";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import Link from 'next/link';
import { signIn, signOut} from 'next-auth/react';
import { useSession } from "next-auth/react";
import LoginHeader from './LoginHeader';
import LoginTab from './LoginTab';

type LoginFormInputs = {
    email: string;
    password: string;
};

const Login = () => {
    const router = useRouter();
    const [isError, setError] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const { data: session, status } = useSession();
    const [showPasswords, setShowPasswords] = useState({
        password: false
    });
    const {
        register,
        handleSubmit,
        formState: { errors, isValid },
    } = useForm({
        resolver: yupResolver(schema),
        mode: "onChange",
    });

    useEffect(() => {
        signOut({ redirect: false });
    }, []);
   
    const togglePasswordVisibility = (field: "password") => {
        setShowPasswords((prev) => ({
            ...prev,
            [field]: !prev[field],
        }));
    };
    // Print session data to the console
    console.log("Session data:", status);

    // Helper function to get user-friendly error messages
    const getErrorMessage = (error: string | undefined): string => {
        if (!error) return "Login credentials are invalid";
        
        // Map NextAuth error types to user-friendly messages
        const errorMessages: Record<string, string> = {
            "CredentialsSignin": "Invalid email or password. Please check your credentials and try again.",
            "EmailSignin": "Error sending email. Please try again later.",
            "OAuthSignin": "Error signing in with OAuth provider.",
            "OAuthCallback": "Error in OAuth callback.",
            "OAuthCreateAccount": "Could not create OAuth account.",
            "EmailCreateAccount": "Could not create email account.",
            "Callback": "Error in callback handler.",
            "OAuthAccountNotLinked": "Email already associated with another account.",
            "SessionRequired": "Please sign in to access this page.",
        };

        // Check if it's a known NextAuth error type
        if (errorMessages[error]) {
            return errorMessages[error];
        }

        // If it's already a user-friendly message, return it as is
        if (error.length > 20 || error.includes(" ")) {
            return error;
        }

        // Default fallback
        return "Invalid email or password. Please check your credentials and try again.";
    };

    const onSubmit = async(data: any) => {
        setLoading(true);
        setError(false);
        setErrorMessage("");
        try {
            const signInData = await signIn('credentials',{
                email : data.email,
                password : data.password,
                usertype : "USER",
                redirect: false, // Prevent auto-redirect
            })
            console.log(signInData);
            
            if (signInData?.ok) {
                toast.success("Login successful!");
                setError(false);
                setErrorMessage("");
                console.log("sessi", session);
                
                router.push("/dashboard"); // Redirect to dashboard
            } else {
                setError(true);
                setLoading(false);
                const friendlyError = getErrorMessage(signInData?.error || undefined);
                setErrorMessage(friendlyError);
                toast.error(friendlyError);
            }
        } catch (error: any) {
            console.log("error",error);
            setError(true);
            setLoading(false);
            const msg = error?.message || "An unexpected error occurred. Please try again.";
            setErrorMessage(msg);
            toast.error(msg);
        } 
    };

    return (
        <form id="loginForm" autoComplete="off" onSubmit={handleSubmit(onSubmit)}>
            <LoginHeader/>
            <LoginTab/>
            {isError && (
                <div className="mb-3 text-red-500 text-center mb-3">
                    <h3 className="text-md text-red-500 mt-1">{errorMessage}</h3>
                </div>
            )}
            <div className="mb-3">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                    Email
                    {errors.email && (
                        <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>
                    )}
                </label>

                <input
                    type="email"
                    {...register("email", { required: "Email is required" })}
                    placeholder="Enter your email here"
                    className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                    autoComplete="off"
                />
                
            </div>

            <div className="mb-3">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">Password
                {errors.password && (
                    <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>
                )}
                </label>
                <div className="relative">
                    <input 
                        type={showPasswords.password ? "text" : "password"}
                        {...register("password", { required: "Password is required" })}
                        placeholder="Enter your password here"
                        name='password'
                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]" 
                        autoComplete="off"
                    />
                    <button
                        type="button"
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#535353] cursor-pointer bg-transparent border-none p-0"
                        onClick={() => togglePasswordVisibility('password')}
                        tabIndex={-1}
                        aria-label={showPasswords.password ? "Hide password" : "Show password"}
                    >
                        {/* {showPasswords.password ? (
                            <EyeIcon className="h-5 w-5" />
                        ) : (
                            <EyeSlashIcon className="h-5 w-5" />
                        )} */}
                    </button>
                </div>
            </div>

            {/* Forgot password */}
            <div className="flex justify-end items-center lg:mb-8 md:mb-6 sm:mb-5 mb-5">
                <Link
                href="/forgot-password"
                className="lg:text-[18px] md:text-[16px] sm:text-[15px] text-[15px] font-medium text-[#535353] hover:text-[#6634B1]"
                >
                Forgot password?
                </Link>
            </div>

            <div className="flex flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px]  justify-center">
                <button 
                    type="submit"
                    className={`${loading ? "cursor-not-allowed" : "cursor-pointer"} h-[45px] lg:h-[56px] lg:h-[50px] min-w-[125px] w-[50%] sm:w-auto bg-[#6634B1] text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#ee34b1] leading-[16px]`}
                    disabled={loading}
                >
                    {loading ? (
                        <span className="flex items-center justify-center">
                            <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                            </svg>
                            Logging in...
                        </span>
                    ) : (
                        'Login'
                    )}
                </button>
                <button 
                    type="reset"
                    className="cursor-pointer h-[45px] lg:h-[56px] lg:h-[50px] min-w-[125px]  w-[50%] sm:w-auto bg-[#fff] text-[#6634B1] text-[14px] sm:text-[18px] border border-[#6634B1] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#6634B1] hover:text-[#fff] leading-[16px]"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
};

export { Login };