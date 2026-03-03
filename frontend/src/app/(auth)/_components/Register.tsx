"use client";

import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { schema } from "../signup/_schemas/signup.schema";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import LoginHeader from "./LoginHeader";
import LoginTab from "./LoginTab";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/lib/store/hooks";
import { setUser } from "@/lib/store/slices/auth-slice";
//import axiosInstance from "@/utils/axios";
import CountryCodeSelector from "./CountryCodeSelector";
import { UserRegistrationApi } from "@/lib/api/userRegistrationApi";

type RegisterFormData = {
  fname: string;
  lname: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
};

const Register: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countryCode, setCountrycode] = useState('');
  const router = useRouter();
  const dispatch = useAppDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RegisterFormData>({
    resolver: yupResolver(schema),
    mode: "onChange",
  });

  const onSubmit: SubmitHandler<RegisterFormData> = async (data) => {
    setLoading(true);

    try {
      const payload = {
        firstName: data.fname,
        lastName: data.lname,
        email: data.email,
        mobile: data.mobile,
        password: data.password,
        //  countryCode: 
        countryCode
      };
      //const  response = await axiosInstance.post("/users/user-registration", payload);
      const response = await UserRegistrationApi(payload);
      const result = response
      if (!result.error) {
        const userId = result?.responseData?.[0]?.userId;
        if (typeof window !== "undefined") sessionStorage.setItem("Sid", userId);
        if (userId) dispatch(setUser({ id: userId }));
        toast.success("Registration successful!");
        router.push("/verify-otp");
      } else {
        setLoading(false);
        toast.error(result.message || "Registration failed");
      }
    } catch (error: any) {
      setLoading(false);
      toast.error(error?.response?.data?.message || error?.message || "Registration failed");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" autoComplete="off">
      <LoginHeader />
      <LoginTab />
      {/* First Name */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          First Name
          {errors.fname && (
            <p className="text-sm text-red-500 mt-1">{errors.fname.message}</p>
          )}
        </label>
        <input
          {...register("fname")}
          type="text"
          placeholder="First Name"
          className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
          autoComplete="off"
        />
      </div>
      {/* Last Name */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          Last Name
          {errors.lname && (
            <p className="text-sm text-red-500 mt-1">{errors.lname.message}</p>
          )}
        </label>
        <input
          {...register("lname")}
          type="text"
          placeholder="Last Name"
          className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
          autoComplete="off"
        />
      </div>
      {/* Email */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          Email Address
          {errors.email && (
            <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>
          )}
        </label>
        <input
          {...register("email")}
          type="email"
          placeholder="you@example.com"
          className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
          autoComplete="off"
        />
      </div>
      {/* Mobile Number */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          Mobile Number
          {errors.mobile && (
            <p className="text-sm text-red-500 mt-1">{errors.mobile.message}</p>
          )}
        </label>
        <div className="flex items-center gap-[15px] mb-2">
          <div className="relative w-[150px]">
            <CountryCodeSelector
              onSelectionChange={(dialCode: string) => setCountrycode(dialCode)}
              defaultValue="UK"
            />

          </div>
          <input
            {...register("mobile")}
            type="tel"
            placeholder="Phone number"
            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
            autoComplete="off"
          />
        </div>
      </div>
      {/* Password */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          Password
          {errors.password && (
            <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>
          )}
        </label>
        <div className="relative">
          <input
            {...register("password")}
            type={showPassword ? "text" : "password"}
            placeholder="Create password"
            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#535353] cursor-pointer"
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeIcon className="h-5 w-5" />
            ) : (
              <EyeSlashIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      {/* Confirm Password */}
      <div className="mb-3">
        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
          Verify Password
          {errors.confirmPassword && (
            <p className="text-sm text-red-500 mt-1">{errors.confirmPassword.message}</p>
          )}
        </label>
        <div className="relative">
          <input
            {...register("confirmPassword")}
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Confirm password"
            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((v) => !v)}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#535353] cursor-pointer"
            tabIndex={-1}
          >
            {showConfirmPassword ? (
              <EyeIcon className="h-5 w-5" />
            ) : (
              <EyeSlashIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      {/* Buttons */}
      <div className="flex flex-row items-center md:gap-[20px] sm:gap-[10px] gap-[10px] justify-center">
        <button
          type="submit"
          className={`h-[45px] lg:h-[56px] min-w-[125px] w-[50%] sm:w-auto bg-[#6634B1] text-white text-[14px] sm:text-[18px] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#ee34b1] leading-[16px] ${loading ? "cursor-not-allowed" : "cursor-pointer"}`}
          disabled={loading}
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
            "Create Account"
          )}
        </button>
        <button
          type="reset"
          className="h-[45px] lg:h-[56px] min-w-[125px] w-[50%] sm:w-auto bg-[#fff] text-[#6634B1] text-[14px] sm:text-[18px] border border-[#6634B1] md:py-[12px] py-[9px] px-[30px] rounded-[10px] transition-colors duration-300 ease-in-out hover:bg-[#6634B1] hover:text-[#fff] leading-[16px] cursor-pointer"
          onClick={() => reset()}
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export { Register };
