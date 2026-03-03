import React, { useState, useEffect } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { StepOneFormValues } from "../_schemas/stepOneFrom.schema";
import { StepTwoFormValues } from "../_schemas/stepTwpForm.schema";
import { stepThreeFormSchema, StepThreeFormValues } from "../_schemas/stepThreeForm.schema";

type StepFormThreeProps = {
    currentStep: number;
    stepOneData: StepOneFormValues | null;
    stepTwoData: StepTwoFormValues | null;
    onNextStep: (data: StepThreeFormValues) => void;
};

const StepFormThree: React.FC<StepFormThreeProps> = ({ 
    currentStep, 
    stepOneData, 
    stepTwoData, 
    onNextStep 
}) => {
    const [isProcessing, setIsProcessing] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting, isValid },
        watch,
        setValue,
        reset
    } = useForm<StepThreeFormValues>({
        resolver: yupResolver(stepThreeFormSchema),
        mode: "onChange",
        defaultValues: {
            paymentOption: "payNow"
        }
    });

    // Prefill form data when component mounts or when step data changes
    useEffect(() => {
        if (stepOneData || stepTwoData) {
            // Prefill mobile number from either step (prioritizing step two if both exist)
            const mobileNumber = stepTwoData?.mobileNumber || stepOneData?.mobileNumber || "";
            
            // Prefill recipient name as first name if available
            const recipientName = stepOneData?.recipientName || "";
            
            // Prefill address from step two if available
            const address = stepTwoData?.address || "";

            if (mobileNumber) {
                setValue("mobileNumber", mobileNumber);
            }
            
            if (recipientName) {
                setValue("firstName", recipientName);
            }

            if (address) {
                setValue("billingAddress", address);
            }
        }
    }, [stepOneData, stepTwoData, setValue]);

    const onSubmit: SubmitHandler<StepThreeFormValues> = async (data) => {
        console.log("Submitting payment form:", data);
        console.log("StepOne Data:", stepOneData);
        console.log("StepTwo Data:", stepTwoData);
        
        setIsProcessing(true);
        
        try {
            // Simulate API call with processing message
            await new Promise((res) => setTimeout(res, 2000));
            
            // Reset processing state
            setIsProcessing(false);
            
            // Call onNextStep with the form data
            onNextStep(data);
        } catch (error) {
            setIsProcessing(false);
            alert("Payment failed. Please try again.");
        }
    };

    // Watch payment option to show dynamic pricing
    const paymentOption = watch("paymentOption");
    
    // Calculate amounts based on stepOneData (assuming voucher contains the amount)
    const totalAmount = stepOneData?.voucher ? parseInt(stepOneData.voucher) : 200;
    const payNowAmount = totalAmount;
    const partialPayAmount = Math.round(totalAmount * 0.1); // 10% now
    const laterPayAmount = totalAmount - partialPayAmount;
    
    return (
        <>
            <form id="formStep3" onSubmit={handleSubmit(onSubmit)}>
                <div
                    className="step-form lg:mt-0 mt-[60px]"
                    style={{ display: currentStep === 3 ? 'flex' : 'none' }}
                >
                    {/* Mobile Header */}
                    <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
                        <span className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
                            <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
                        </span>
                        <h2 className="text-center text-[18px] text-[#000] font-semibold">
                            Payment Details
                        </h2>
                    </div>

                    {/* Desktop Header */}
                    <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:pl-[50px] xl:pl-[15px] pl-[0] 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
                        Payment Details
                    </h2>

                    <div className="flex xl:flex-row flex-col xl:gap-0 gap-5 lg:mb-[0] mb-[70px]">
                        {/* Left Column - Personal Information */}
                        <div className="xl:w-1/2 lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
                            {/* Name Fields */}
                            <div className="mb-3">
                                <div className="flex md:flex-row flex-col gap-3">
                                    <div className="md:w-1/2 w-full">
                                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                            First Name *
                                        </label>
                                        <input
                                            type="text"
                                            {...register("firstName")}
                                            placeholder="Enter name here"
                                            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                        />
                                        {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>}
                                    </div>
                                    <div className="md:w-1/2 w-full">
                                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                            Last Name *
                                        </label>
                                        <input
                                            type="text"
                                            {...register("lastName")}
                                            placeholder="Enter last name here"
                                            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                        />
                                        {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Mobile Number */}
                            <div className="mb-3">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Mobile Number *
                                </label>
                                <input
                                    type="tel"
                                    {...register("mobileNumber")}
                                    placeholder="Enter mobile number here"
                                    className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                />
                                {errors.mobileNumber && <p className="text-red-500 text-sm mt-1">{errors.mobileNumber.message}</p>}
                            </div>

                            {/* Email */}
                            <div className="mb-3">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Email Address *
                                </label>
                                <input
                                    type="email"
                                    {...register("email")}
                                    placeholder="Enter email here"
                                    className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                />
                                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
                            </div>

                            {/* Billing Address */}
                            <div className="mb-3">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Billing Address *
                                </label>
                                <input
                                    type="text"
                                    {...register("billingAddress")}
                                    placeholder="Enter billing address here"
                                    className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                />
                                {errors.billingAddress && <p className="text-red-500 text-sm mt-1">{errors.billingAddress.message}</p>}
                            </div>

                            {/* City and State */}
                            <div className="mb-3">
                                <div className="flex sm:flex-row flex-col gap-3">
                                    <div className="sm:w-1/2 w-full">
                                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                            City *
                                        </label>
                                        <input
                                            type="text"
                                            {...register("city")}
                                            placeholder="Enter city"
                                            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                        />
                                        {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>}
                                    </div>
                                    <div className="sm:w-1/2 w-full">
                                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                            State / Province *
                                        </label>
                                        <input
                                            type="text"
                                            {...register("stateProvince")}
                                            placeholder="Enter state/province"
                                            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                        />
                                        {errors.stateProvince && <p className="text-red-500 text-sm mt-1">{errors.stateProvince.message}</p>}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Payment Information */}
                        <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
                            {/* Payment Options */}
                            <div className="w-full py-[10px] 2xl:px-[30px] lg:px-[20px] px-[15px] border border-[#B2B2B2] lg:rounded-[20px] rounded-[10px] mb-5">
                                <div className="border-b border-[#B2B2B2]">
                                    <label className="flex items-start justify-between cursor-pointer transition-all 2xl:py-[20px] lg:py-[10px] py-[5px]">
                                        <div className="w-[90%]">
                                            <h3 className="2xl:text-[24px] lg:text-[20px] text-[16px] font-semibold text-[#000] mb-[10px]">
                                                Choose when to pay
                                            </h3>
                                            <p className="2xl:text-[18px] lg:text-[16px] text-[14px] text-[#999999]">
                                                Pay ${payNowAmount} now
                                            </p>
                                        </div>
                                        <input
                                            type="radio"
                                            {...register("paymentOption")}
                                            value="payNow"
                                            className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-[#6634B1] mt-1 cursor-pointer"
                                        />
                                    </label>
                                </div>
                                <div>
                                    <label className="flex items-start justify-between cursor-pointer transition-all 2xl:py-[20px] lg:py-[10px] py-[5px]">
                                        <div className="w-[90%]">
                                            <h3 className="2xl:text-[24px] lg:text-[20px] text-[16px] font-semibold text-[#000] mb-[10px]">
                                                Pay part now, part later
                                            </h3>
                                            <p className="2xl:text-[18px] lg:text-[16px] text-[14px] text-[#999999]">
                                                Pay ${partialPayAmount} now, ${laterPayAmount} charged later. No extra fees.
                                            </p>
                                        </div>
                                        <input
                                            type="radio"
                                            {...register("paymentOption")}
                                            value="payLater"
                                            className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-[#6634B1] mt-1 cursor-pointer"
                                        />
                                    </label>
                                </div>
                                {errors.paymentOption && <p className="text-red-500 text-sm mt-1">{errors.paymentOption.message}</p>}
                            </div>

                            {/* Card Information */}
                            <div className="2xl:mt-[30px] mt-[20px]">
                                {/* Card Number */}
                                <div className="mb-3">
                                    <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                        Card Number *
                                    </label>
                                    <input
                                        type="text"
                                        {...register("cardNumber")}
                                        placeholder="1234 5678 9012 3456"
                                        maxLength={16}
                                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                    />
                                    {errors.cardNumber && <p className="text-red-500 text-sm mt-1">{errors.cardNumber.message}</p>}
                                </div>

                                {/* Expiry and CVV */}
                                <div className="mb-3">
                                    <div className="flex gap-3">
                                        <div className="w-1/2">
                                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                                Expiration *
                                            </label>
                                            <input
                                                type="text"
                                                {...register("expiry")}
                                                placeholder="MM/YY"
                                                maxLength={5}
                                                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                            />
                                            {errors.expiry && <p className="text-red-500 text-sm mt-1">{errors.expiry.message}</p>}
                                        </div>
                                        <div className="w-1/2">
                                            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                                CVV *
                                            </label>
                                            <input
                                                type="text"
                                                {...register("cvv")}
                                                placeholder="123"
                                                maxLength={3}
                                                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none focus:border-[#6634B1] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                                            />
                                            {errors.cvv && <p className="text-red-500 text-sm mt-1">{errors.cvv.message}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Submit Button */}
                {currentStep === 3 && (
                    <div className="2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
                        <button
                            type="submit"
                            disabled={isSubmitting || isProcessing || !isValid}
                            className={`w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out ${
                                (isSubmitting || isProcessing || !isValid)
                                    ? 'bg-gray-400 cursor-not-allowed' 
                                    : 'bg-[#6634B1] hover:bg-[#5528A1] cursor-pointer'
                            }`}
                        >
                            {isProcessing ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Processing payment...
                                </>
                            ) : (
                                `Pay ${paymentOption === 'payNow' ? `$${payNowAmount}` : `$${partialPayAmount}`} now`
                            )}
                        </button>
                    </div>
                )}
            </form>
        </>
    );
};

export default StepFormThree;