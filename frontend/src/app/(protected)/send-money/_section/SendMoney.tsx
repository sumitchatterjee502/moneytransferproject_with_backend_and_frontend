"use client";
import React, { useState, useEffect } from "react";
import Currency from "./Currency";
import RecipientDetails from "./RecipientDetails";
import ConfirmPayment from "./ConfirmPayment";
import { StepOneFormValues } from "../_schemas/stepOneForm.schema";
import { stepTwoFormValues } from "../_schemas/stepTwoForm.schema";
import PaymentPage from "../../payment/page";
import { useSession } from "next-auth/react";
import ProgressBar from "@/app/component/common/ProgressBar";
import axiosInstance from "@/utils/axios";

type Step1Meta = {
  youSend: string;
  theyReceive: string;
  sendCurrency: string;
  receiveCurrency: string;
  senderCountry: string;
  receiveCountry: string;
};

type SendMoneyProps = {
  retryTxnId?: string;
  isRetry?: boolean;
};

const SendMoney = ({ retryTxnId = "", isRetry = false }: SendMoneyProps) => {
  const { data: session } = useSession();
  console.log("session", session);
  const [currentStep, setCurrentStep] = useState(1);
  const [currencyData, setCurrencyData] = useState<StepOneFormValues | null>(
    null
  );
  const [fee, setFee] = useState<string>("")
  const [total, setTotal] = useState<string>("")
  const [transactionId, setTransactionId] = useState<string>(retryTxnId)
  const [recipientDetails, setRecipientDetails] =
    useState<stepTwoFormValues | null>(null);
  const [calculatedMoney, setCalculatedMoney] = useState("")
  // const [transaction, setTransaction] = useState(false)
  const [selectedFname, setSelectedFname] = useState("")
  const [selectedLname, setSelectedLname] = useState("")
  const [selectedCity, setSelectedCity] = useState("")
  const [selectedMob, setSelectedMob] = useState("")
  const [step1Meta, setStep1Meta] = useState<Step1Meta | null>(null);
  const [loadingRetry, setLoadingRetry] = useState(false);
  console.log("transactionId", transactionId)

  // Handle retry: fetch transaction data and populate form
  useEffect(() => {
    if (isRetry && retryTxnId && session?.user?.token) {
      setLoadingRetry(true);
      (async () => {
        try {
          const token = (session as any)?.user?.token as string;
          const res = await axiosInstance.post(
            "users/fetch-transctions",
            { txnId: retryTxnId },
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (res?.status === 200 && !res.data?.error && res.data?.responseData) {
            const tx = res.data.responseData;
            
            // Set transaction ID
            setTransactionId(retryTxnId);
            
            // Set recipient details
            if (tx.recipient) {
              setRecipientDetails({
                firstName: tx.recipient.firstName || "",
                lastName: tx.recipient.lastName || "",
                mobile: tx.recipient.mobile || "",
                city: tx.recipient.city || "",
                purpose: tx.recipient.purposeOfTransfer || "",
                amount: String(tx.receivedAmount || 0),
              });
              
              setSelectedFname(tx.recipient.firstName || "");
              setSelectedLname(tx.recipient.lastName || "");
              setSelectedCity(tx.recipient.city || "");
              setSelectedMob(tx.recipient.mobile || "");
            }
            
            // Set calculated money (received amount in USD)
            setCalculatedMoney(String(tx.receivedAmount || 0));
            
            // Set fee and total
            setFee(String(tx.fee || 0));
            setTotal(String(tx.totalGBP || 0));
            
            // Set step 1 meta (approximate values - API might not return all)
            setStep1Meta({
              youSend: String(tx.purchaseValueGBP || tx.sendAmount || 0),
              theyReceive: String(tx.receivedAmount || 0),
              sendCurrency: "GBP",
              receiveCurrency: "USD",
              senderCountry: "GB",
              receiveCountry: "US",
            });
            
            // Set currency data (approximate)
            setCurrencyData({
              sender: String(tx.purchaseValueGBP || tx.sendAmount || 0),
              receiver: String(tx.receivedAmount || 0),
            } as StepOneFormValues);
            
            // Navigate to step 3 (payment step)
            setCurrentStep(3);
          }
        } catch (error) {
          console.error("Failed to load transaction for retry:", error);
        } finally {
          setLoadingRetry(false);
        }
      })();
    }
  }, [isRetry, retryTxnId, session]);
  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleStepOneNext = (data: StepOneFormValues, meta: Step1Meta) => {
    setCurrencyData(data);
    setStep1Meta(meta);
    console.log("Step1 meta to next step →", meta);
    nextStep();
  };


  const handleStepTwoNext = (data: stepTwoFormValues) => {
    setRecipientDetails(data);  // ✅ fills stepTwoData
    nextStep(); 
  };

  const handleStepThreeChange = (dataFormStepOne?: StepOneFormValues, dataFormStepTwo?: stepTwoFormValues) => {
    if (dataFormStepOne) {
      setCurrencyData(dataFormStepOne)
    }

    if (dataFormStepTwo) {
      setRecipientDetails(dataFormStepTwo)
    }
    nextStep()
  }

  // Show loading state while fetching retry transaction data
  if (loadingRetry) {
    return (
      <div className="2xl:px-[40px] px-[0]">
        <div className="lg:bg-white bg-transparent rounded-[20px] lg:shadow-lg shadow-none w-full 2xl:py-[50px] lg:py-[30px] py-[0px] 2xl:px-[30px] lg:py-[10px] py-[0px]">
          <div className="flex items-center justify-center h-64">
            <span className="text-gray-500">Loading transaction details...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      
        <div className="2xl:px-[40px] px-[0]">
          <div className="lg:bg-white bg-transparent rounded-[20px] lg:shadow-lg shadow-none w-full 2xl:py-[50px] lg:py-[30px] py-[0px] 2xl:px-[30px] lg:py-[10px] py-[0px]">
            {/* step 1*/}

            <ProgressBar currentStep={currentStep} />

            <Currency
              currentStep={currentStep}
              onNextStep={handleStepOneNext}
              calculatedMoney={calculatedMoney}
              setCalculatedMoney={setCalculatedMoney}
              setSelectedFname={setSelectedFname}
              setSelectedLname={setSelectedLname}
              setSelectedCity={setSelectedCity}
              setSelectedMob={setSelectedMob}
            />

            {/* step 2 */}

            <RecipientDetails
              currentStep={currentStep}
              onNextStep={handleStepTwoNext}
              calculatedMoney={calculatedMoney}
              setFee={setFee}
              setTotal={setTotal}
              setTransactionId={setTransactionId}
              selectedFname={selectedFname}
              selectedLname={selectedLname}
              selectedCity={selectedCity}
              selectedMob={selectedMob}
              youSend={step1Meta?.youSend ?? ""}
              theyReceive={step1Meta?.theyReceive ?? calculatedMoney}
              sendCurrency={step1Meta?.sendCurrency ?? "GBP"}
              receiveCurrency={step1Meta?.receiveCurrency ?? "USD"}
            />

            {/* step 3 */}

            <ConfirmPayment
              currentStep={currentStep}
              onNextStep={handleStepThreeChange}
              stepOneData={currencyData}
              stepTwoData={recipientDetails}
              calculatedMoney={calculatedMoney}
              fee={fee}
              total={total}
              transactionId={transactionId}
            />

          </div>
        </div>

    </>
  );
};

export default SendMoney;