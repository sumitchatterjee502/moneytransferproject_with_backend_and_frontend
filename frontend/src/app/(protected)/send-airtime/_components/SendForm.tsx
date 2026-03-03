'use client';
import Link from "next/link";
import React,{useState, useEffect} from "react";
import StepOneFrom from "./StepOneFrom";
import StepFromTwo from "./StepFromTwo";
import StepFromThree from "./StepFromThree";
import { useSession } from "next-auth/react";
import ProgressBar from "@/app/component/common/ProgressBar";
import axiosInstance from "@/utils/axios";
import { useDispatch } from "react-redux";
import { setTransactionRef } from "@/lib/store/slices/airtime-bill-slice";
import { setCreateTransactionDetails } from "@/lib/store/slices/airtime-bill-slice";

// 👇 reuse the same shape you used in StepFromTwo's onNextStep
type Step2Payload = {
  confirmDetails: {
    mno: string;
    currency: string;
    mobileNumber: string;
    countryCode: string;
    voucher: string;
    amount?: string;
  };
  amounts: any; // or type properly if you want
};

type SendFormProps = {
  retryTransactionRef?: string;
  isRetry?: boolean;
};

const SendForm: React.FC<SendFormProps> = ({ retryTransactionRef = "", isRetry = false }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const { data: session } = useSession();
  const dispatch = useDispatch();

  // ⭐ NEW: keep the data coming from Step 2
  const [step2Payload, setStep2Payload] = useState<Step2Payload | null>(null);
  const [loadingRetry, setLoadingRetry] = useState(false);

  // Handle retry: fetch transaction data and populate form
  useEffect(() => {
    if (isRetry && retryTransactionRef && session?.user?.token) {
      setLoadingRetry(true);
      (async () => {
        try {
          const token = (session as any)?.user?.token as string;
          const { data } = await axiosInstance.post(
            "/users/fetch-transactions",
            { transactionRef: retryTransactionRef },
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (!data?.error && data?.responseData?.length) {
            const tx = data.responseData[0];
            
            // Set transaction ref in Redux
            dispatch(setTransactionRef(retryTransactionRef));
            
            // Set transaction details in Redux
            if (tx) {
              dispatch(setCreateTransactionDetails(tx));
            }
            
            // Build step2Payload from transaction data
            const payload: Step2Payload = {
              confirmDetails: {
                mno: tx.mno || "",
                currency: tx.currency || "",
                mobileNumber: tx.mobile || "",
                countryCode: tx.countryCode || "+263",
                voucher: tx.amount || tx.voucher || "25",
                amount: tx.amount || tx.voucher || "25",
              },
              amounts: tx, // Store full transaction details
            };
            
            setStep2Payload(payload);
            
            // Navigate directly to step 3 (payment step)
            setCurrentStep(3);
          }
        } catch (error) {
          console.error("Failed to load transaction for retry:", error);
        } finally {
          setLoadingRetry(false);
        }
      })();
    }
  }, [isRetry, retryTransactionRef, session, dispatch]);

  const nextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };


  // 👉 Step 1 just goes to next step, no payload
  const handleStep1Next = () => {
    nextStep();
  };

  // 👉 Step 2 receives payload from /users/fetch-transactions
  const handleStep2Next = (payload: Step2Payload) => {
    setStep2Payload(payload);   // ⭐ store it
    nextStep();                 // go to Step 3
  };

  // 👉 Step 3 can still just move forward after payment
  const handleStep3Next = () => {
    nextStep();
  };

  if (loadingRetry) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="text-gray-500">Loading transaction details...</span>
      </div>
    );
  }

  return(
    <>
      <ProgressBar currentStep={currentStep} />
    
      {/* Step 1 */}
      <StepOneFrom
        currentStep={currentStep}
        onNextStep={handleStep1Next}
      />

      {/* Step 2 → sends payload up */}
      <StepFromTwo
        currentStep={currentStep}
        onNextStep={handleStep2Next}
        prevStep={prevStep}
      />

      {/* Step 3 → receives payload from Step 2 */}
      <StepFromThree
        currentStep={currentStep}
        onNextStep={handleStep3Next}
        prevStep={prevStep}
        step2Payload={step2Payload}   // ⭐ NEW PROP
      />
    </>
  )
}

export default SendForm;
