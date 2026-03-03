// src/app/(protected)/electricity-bill/_components/SendForm.tsx
'use client';
import Link from "next/link";
import React,{useState, useEffect} from "react";
import StepOneFrom from "./StepFromOne";
import StepFormTwo from "./StepFromTwo";
import StepFormThree from "./StepFromThree";
import { StepOneFormValues } from "../_schemas/stepOneFrom.schema";
import { StepTwoFormValues } from "../_schemas/stepTwpForm.schema";
import ProgressBar from "@/app/component/common/ProgressBar";
import { useSession } from "next-auth/react";
import { fetchTransactions } from "@/lib/api/electricityApi";
import { useAppDispatch } from "@/lib/store/hooks";
import { setTransactionRef, setStepOneForm, setTransactionDetails as setElcTransactionDetails } from "@/lib/store/slices/electricity-bill-slice";
import { setTransactionRef as setAirtimeTransactionRef } from "@/lib/store/slices/airtime-bill-slice";

type SendFormProps = {
  retryTransactionRef?: string;
  isRetry?: boolean;
};

const SendForm: React.FC<SendFormProps> = ({ retryTransactionRef = "", isRetry = false }) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [stepOneData, setStepOneData] = useState<StepOneFormValues | null>(null);
    const [stepTwoData, setStepTwoData] = useState<StepTwoFormValues | null>(null);
    const [transactionDetails, setTransactionDetails] = useState<any | null>(null);
    const { data: session } = useSession();
    const dispatch = useAppDispatch();
    const [loadingRetry, setLoadingRetry] = useState(false);

    // Handle retry: fetch transaction data and populate form
    useEffect(() => {
      if (isRetry && retryTransactionRef && session?.user?.token) {
        setLoadingRetry(true);
        (async () => {
          try {
            const token = (session as any)?.user?.token as string;
            const api = await fetchTransactions(token, retryTransactionRef);

            if (!api?.error && api?.responseData?.length) {
              const tx = api.responseData[0];
              
              // Set transaction ref in Redux (both slices)
              dispatch(setTransactionRef(retryTransactionRef));
              dispatch(setAirtimeTransactionRef(retryTransactionRef));
              
              // Set transaction details
              dispatch(setElcTransactionDetails(tx));
              setTransactionDetails(tx);
              
              // Build stepOneData from transaction
              const stepOne: StepOneFormValues = {
                currency: tx.currency || "USD",
                mobileNumber: tx.mobile || "",
                voucher: tx.amount || "25",
                customAmount: tx.amount || "",
                meterNumber: String(tx.meterNumber || ""),
              } as StepOneFormValues;
              
              setStepOneData(stepOne);
              dispatch(setStepOneForm(stepOne));
              
              // Build stepTwoData (minimal, as step 2 mainly fetches transaction)
              const stepTwo: StepTwoFormValues = {
                mobileNumber: tx.mobile || "",
                networkProvider: tx.mno || "ZETDC",
              } as StepTwoFormValues;
              
              setStepTwoData(stepTwo);
              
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
        if (currentStep < 3) {
            setCurrentStep(currentStep + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleStepOneNext = (data: StepOneFormValues) => {
        setStepOneData(data);
        nextStep();
    };
    
    // ⬇️ now this receives `txDetails` from StepFormTwo
    const handleStepTwoNext = (data: StepTwoFormValues, txDetails: any) => {
        setStepTwoData(data);
        setTransactionDetails(txDetails);  // 👈 save here
        nextStep();
    };

    // you can keep this if you still need it later
    const handleStepThreeChange = (
      dataFromStepOne?: StepOneFormValues,
      dataFromStepTwo?: StepTwoFormValues
    ) => {
        if (dataFromStepOne) setStepOneData(dataFromStepOne);
        if (dataFromStepTwo) setStepTwoData(dataFromStepTwo);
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
            {/* step indicator UI ... */}
            <ProgressBar currentStep={currentStep} />

            <StepOneFrom 
                currentStep={currentStep}
                onNextStep={handleStepOneNext}
            />

            <StepFormTwo
                currentStep={currentStep}
                onNextStep={handleStepTwoNext} // 👈 now passes txDetails also
            />

            <StepFormThree
                currentStep={currentStep}
                onNextStep={handleStepThreeChange}
                stepOneData={stepOneData}
                stepTwoData={stepTwoData}
                transactionDetails={transactionDetails}  // 👈 NEW PROP
            />
        </>
    )
}

export default SendForm;
