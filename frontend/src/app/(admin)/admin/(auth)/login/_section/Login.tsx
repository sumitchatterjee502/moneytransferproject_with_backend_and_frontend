"use client";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { schema } from "../_schema/login.schema";
import { yupResolver } from "@hookform/resolvers/yup";
import PasswordValidation from "../../../../../../utils/PasswordValidation";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { string } from "yup";

type LoginFormInputs = {
  email: string;
  password: string;
  // authenticationType: "LDAP" | "Local" | "SSO";
};

const Login = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState({
    password: false,
  });
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isValid },
  } = useForm<LoginFormInputs>({
    resolver: yupResolver(schema),
    mode: "onChange",
  });
  const passwordToggle = (field: "password") => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const onSubmit = async (data: LoginFormInputs) => {
    setLoading(true)
    try{
       const res = await signIn("adminCredentials", {
      emailId: data.email, 
      password: data.password,
      redirect: false,
    });

      console.log("signIn result", res);

    if (res?.ok) {
      router.push("/admin/dashboard");
    }else{
      setLoading(false)
      if(res?.error?.includes("Admin")){
        setError("email", { message: res?.error || "Invalid email" });
      }else if(res?.error?.includes("credentials") ){
        setError("password", { message: res?.error || "Invalid password"})
      }
    }

    }catch(err){
      setLoading(false)
      console.log("admin login err:",err)
    }
   
  };

  return (
    <div>
      <div className="w-full h-[200px] sm:h-[250px] relative overflow-hidden">
        <img
          src="/images/bg_back_login.jpg"
          alt=""
          className="w-full h-full object-cover"
        />
      </div>
      <main className="relative -mt-[120px] sm:-mt-[150px] flex justify-center px-4">
        <div className="flex flex-col sm:flex-row w-full max-w-[680px] rounded-[18px] shadow-2xl overflow-hidden select-none bg-white">
          <div className="flex w-full sm:w-[260px] bg-[#DCC4FF] items-center justify-center p-6">
            <div className="text-white">
              <img
                src="/images/logo.png"
                alt="Senditoo Logo"
                className="max-w-[160px] mx-auto"
              />
            </div>
          </div>
          <div className="flex-1 bg-gradient-to-t from-[#9c6fdb] to-[#9c6fdb] p-6 sm:p-10">
            <form
              className="mx-auto w-full max-w-[360px]"
              onSubmit={handleSubmit(onSubmit)}
            >
              <h1 className="text-white text-[32px] sm:text-[40px] font-semibold leading-tight text-center">
                Hello!
              </h1>
              <p className="text-white/90 text-[20px] sm:text-[25px] -mt-1 mb-8 sm:mb-[50px] text-center">
                Sign in
              </p>

              <label className="block text-white/90 text-sm sm:text-md mb-2">
                Username
                { errors.email && <p>{errors.email.message}</p>}
              </label>
              <div className="relative mb-4">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5 opacity-80"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.118a7.5 7.5 0 0 1 15 0V21a.75.75 0 0 1-.75.75H5.25A.75.75 0 0 1 4.5 21v-.882Z"
                    />
                  </svg>
                </span>
                <input
                  type="text"
                  {...register("email", { required: "Email is required" })}
                  placeholder="Enter username"
                  className="w-full rounded-md bg-white/95 pl-10 pr-3 py-2.5 text-[14px] outline-none shadow-sm placeholder:text-gray-400"
                />
              </div>

              <label className="block text-white/90 text-sm sm:text-md mb-2">
                Password
                {errors.password && <p>{errors.password.message}</p>}
              </label>
              <div className="relative mb-4">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5 opacity-80"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 10.5V7.875a4.875 4.875 0 1 0-9.75 0V10.5M5.25 10.5h13.5v8.25A2.25 2.25 0 0 1 16.5 21H7.5a2.25 2.25 0 0 1-2.25-2.25V10.5Z"
                    />
                  </svg>
                </span>
                <input
                  type={showPassword.password ? "text" : "password"}
                  {...register("password", {
                    required: "Password is required",
                  })}
                  placeholder="Enter password"
                  className="w-full rounded-md bg-white/95 pl-10 pr-10 py-2.5 text-[14px] outline-none shadow-sm placeholder:text-gray-400"
                />
                {/* <PasswordValidation /> */}
                {/* {showPassword.password ? (
                  <EyeIcon
                    className="h-5 w-5 absolute right-3 top-1/2 -translate-y-1/2"
                    onClick={() => passwordToggle("password")}
                  />
                ) : (
                  <EyeSlashIcon
                    className="h-5 w-5 absolute right-3 top-1/2 -translate-y-1/2"
                    onClick={() => passwordToggle("password")}
                  />
                )} */}
              </div>
              <button
                type="submit"
                className="w-full bg-[#6634B1] text-white text-[16px] sm:text-[18px] px-[15px] py-[10px] rounded-[10px] h-[42px] sm:h-[50px] flex items-center justify-center hover:bg-[#EE34B1] transition-all duration-300 ease-in-out shadow-lg cursor-pointer"
                disabled={loading}
              >
                {loading ? (
                  <>
                  
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                  </svg>
                    Logging in...
                  </>
                ) : (
                  "Login"
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
