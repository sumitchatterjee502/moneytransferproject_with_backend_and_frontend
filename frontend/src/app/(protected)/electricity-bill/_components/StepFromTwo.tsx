"use client";
import React, { useState, useEffect } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { stepTwoFormSchema, StepTwoFormValues } from "../_schemas/stepTwpForm.schema";
import { useAppSelector } from "@/lib/store/hooks";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { useAppDispatch } from "@/lib/store/hooks";
import { useDispatch, useSelector } from "react-redux";
import { fetchTransactions } from "@/lib/api/electricityApi";
import {
    selectStepOneForm,
    selectTransactionRef,
    selectTransactionDetails,
    setTransactionDetails,
  } from "@/lib/store/slices/electricity-bill-slice";
  
  interface StepFormTwoProps {
    currentStep: number;
    onNextStep: (data: StepTwoFormValues, txDetails: any) => void; // 👈 updated
}
type FormState = {
    mobileNumber: string;
    networkProvider: string;
    currency: string;
    voucher: string;
    customAmount?: string;
};

const StepFormTwo: React.FC<StepFormTwoProps> = ({ currentStep, onNextStep }) => {
    const dispatch = useAppDispatch();
    const { data: session } = useSession();
    const stepOneData = useAppSelector(selectStepOneForm);
    console.log("stepOneData",stepOneData);
    const transactionRef = useSelector(
        (state: any) => state.airtimeBill.transactionRef
    );
    const transactionDetails = useAppSelector(selectTransactionDetails);
    const [isSubmitting, setIsSubmitting] = useState(false);
    console.log("transactionRef111", transactionDetails);
    
    const {
        register,
        handleSubmit,
        formState: { errors, isValid },
        reset,
        setValue,
        watch,
    } = useForm<StepTwoFormValues>({
        resolver: yupResolver(stepTwoFormSchema),
        mode: "onChange",
    });

    useEffect(() => {
        if (stepOneData) {
            setValue("recipientName", stepOneData.recipientName || "");
            setValue("meterNumber", stepOneData.meterNumber || "");
            setValue("mobileNumber", stepOneData.mobileNumber || "");
        }
    }, [stepOneData, setValue]);


    const onSubmit: SubmitHandler<StepTwoFormValues> = async (data) => {
        console.log("Form submitted with data:", data);
        // ...
      
        setIsSubmitting(true);
        try {
          const token = session?.user?.token as string | undefined;
          if (!token) {
            toast.error("Please sign in again.");
            setIsSubmitting(false);
            return;
          }
          if (!transactionRef) {
            toast.error("Missing transaction reference. Please go back and confirm Step 1.");
            setIsSubmitting(false);
            return;
          }
      
          const api = await fetchTransactions(token, transactionRef);
          console.log("api", api);
      
          if (api?.error) {
            toast.error(api?.message || "Failed to fetch transaction details.");
            setIsSubmitting(false);
            return;
          }
      
          // decide what exact object you want to keep
          const txDetails = api?.responseData?.[0] ?? api;
      
          // still save in Redux if you like
          dispatch(setTransactionDetails(txDetails));
      
          toast.success(api?.message || "Transaction details fetched.");
      
          // 👇 send both form data and API data to parent (SendForm)
          onNextStep(data, txDetails);
      
        } catch (err: any) {
          console.error("Submit error:", err);
          const msg = err?.response?.data?.message || err?.message || "Something went wrong.";
          toast.error(msg);
        } finally {
          setIsSubmitting(false);
        }
      };
      
      
    const voucherAmount = parseFloat(
        stepOneData?.voucher === "own"
            ? stepOneData?.customAmount || "0"
            : stepOneData?.voucher || "0"
    );

    const feeAmount = stepOneData?.currency === "USD" ? 2 : 3; // keep your rule
    const totalAmount = voucherAmount + 0;
    const isOwn = stepOneData?.voucher === "own";
    const amountToShow = isOwn ? stepOneData?.customAmount : stepOneData?.voucher;
    return (
        <>
            <form id="formStep1" onSubmit={handleSubmit(onSubmit)}>

                <div
                    className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5  2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]"
                    style={{ display: currentStep === 2 ? 'flex' : 'none' }}
                >
                    <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
                        <span className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
                            <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
                        </span>
                        <h2 className="text-center text-[18px] text-[#000] font-semibold">
                            Confirm Details
                        </h2>
                    </div>
                    <div className="xl:w-1/2  lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
                        <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
                            Confirm Details
                        </h2>
                        <div className="mb-3">
                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                Recipients Name
                            </label>
                            <input
                                type="text"
                                placeholder="Recipients Name"
                                {...register("recipientName")}
                                readOnly
                                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] bg-gray-100 cursor-not-allowed rounded-[10px] focus:outline-none"
                            />

                        </div>
                        {/* <div className="mb-3">
                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">Address</label>
                            <input
                                type="text"
                                placeholder="Address"
                                {...register("address")}
                                className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${errors.address ? "border-red-500" : "border-[#B2B2B2]"
                                    }`}
                            />
                            {errors.address && (
                                <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>
                            )}
                        </div> */}
                        <div className="mb-3">
                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                Meter number
                            </label>
                            <input
                                type="text"
                                placeholder="Enter meter number here"
                                {...register("meterNumber")}
                                readOnly
                                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                            />
                        </div>
                        <div className="mb-3">
                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                Mobile number
                            </label>
                            <div className="flex gap-2">
                                <div className="flex items-center gap-[5px] lg:min-w-[115px] min-w-[100px] lg:p-[15px] md:p-[10px] p-[5px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]">
                                    <img src="images/ZW.png" alt="" />
                                    <span className="lg:text-[18px] md:text-[16px] text-[15px] text-[#000]">+263</span>
                                </div>
                                <input
                                    type="text"
                                    placeholder="Enter your number here"
                                    {...register("mobileNumber")}
                                    readOnly
                                    className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] bg-gray-100 cursor-not-allowed rounded-[10px] focus:outline-none"
                                />

                            </div>
                        </div>
                    </div>
                    <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px]  lg:rounded-[0] rounded-[10px] bg-white">
                        <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
                            Payment Amounts
                        </h2>
                        <div className="flex flex-col lg:gap-[20px] gap-[10px]">
                            {/* <div className="grid grid-cols-2 gap-[10px]">
                                <label className="2xl:text-[24px] lg:text-[20px] text-[14px] 2xl:leading-[26px] lg:leading-[22px] leading-[18px] text-[#535353]">
                                    Value
                                </label>
                                <p className="text-right text-[#000] font-semibold 2xl:text-[24px] lg:text-[20px] text-[14px] 2xl:leading-[26px] lg:leading-[22px] leading-[18px]">
                                    {amountToShow
                                        ? `$${amountToShow} ${stepOneData?.currency}`
                                        : "-"}
                                </p>
                            </div> */}
                            <div className="grid grid-cols-2 gap-[10px]">
                            
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                    Purchase Value
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                    {transactionDetails?.purchaseValueInUSD
                                        ? `${transactionDetails?.purchaseValueInUSD} ${stepOneData?.currency}`
                                        : "-"}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-[10px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                     Value in GBP
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                    {/* {transactionDetails?.totalValueInGBP
                                        ? `${transactionDetails?.totalValueInGBP?.toFixed(2)} GBP`
                                        : "-"} */}
                                        {typeof transactionDetails?.totalValueInGBP === 'number' && !isNaN(transactionDetails?.totalValueInGBP)
    ? `${transactionDetails?.totalValueInGBP.toFixed(2)} GBP`
    : '-'}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-[10px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                    Fees
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                    {/* {transactionDetails?.fee
                                        ? `${transactionDetails?.fee?.toFixed(2)} GBP`
                                        : "-"} */}
                                        {typeof transactionDetails?.fee === 'number' && !isNaN(transactionDetails?.fee)
        ? `${transactionDetails?.fee.toFixed(2)} GBP`
        : '-'}
                                </p>
                            </div>
                            {/* <div className="grid grid-cols-2 gap-[10px]">
                                <label className="2xl:text-[24px] lg:text-[20px] text-[14px] 2xl:leading-[26px] lg:leading-[22px] leading-[18px] text-[#535353]">Fees</label>
                                <p className="text-right text-[#000] font-semibold 2xl:text-[24px] lg:text-[20px] text-[14px] 2xl:leading-[26px] lg:leading-[22px] leading-[18px]">
                                    {stepOneData?.currency === "USD" ? "$2.00 USD" : "$3.00 ZIG"}
                                </p>
                            </div> */}
                            <div className="grid grid-cols-2 gap-[10px] lg:pt-[50px] pt-[20px] border-t border-[#B2B2B2] lg:mt-[30px] mt-[15px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">Total</label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                    {/* {`${transactionDetails?.totalPayableGBP?.toFixed(2)} ${`GBP`}`} */}
                                    {typeof transactionDetails?.totalPayableGBP === 'number' && !isNaN(transactionDetails?.totalPayableGBP) 
            ? `${transactionDetails?.totalPayableGBP.toFixed(2)} GBP` 
            : '-'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                {currentStep === 2 && (
                    <div className="2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
                        <button
                            type="submit"
                            // disabled={!isValid}
                            // className={`cursor-pointer w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out ${
                            //     isValid 
                            //         ? 'bg-[#6634B1] hover:bg-[#EE34B1]' 
                            //         : 'bg-gray-400 cursor-not-allowed'
                            // }`}
                            // id="nextBtn"
                            className={`cursor-pointer w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out bg-[#6634B1] hover:bg-[#EE34B1]`}
                        >
                            Confirm
                        </button>
                    </div>
                )}
            </form>
        </>
    )
}

export default StepFormTwo;