// src/app/(protected)/electricity-bill/_components/StepFormThree.tsx
"use client";

import creditCardType from "credit-card-type";
import { SiVisa, SiMastercard, SiAmericanexpress, SiDiscover } from "react-icons/si";
import CustomAlert from "@/shared/CustomAlert";

import React, { useEffect, useMemo, useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import axiosInstance from "@/utils/axios";
import { stepThreeFormSchema, type StepThreeFormValues } from "../_schemas/stepThreeForm.schema";
import { StepOneFormValues } from "../_schemas/stepOneFrom.schema";
import { StepTwoFormValues } from "../_schemas/stepTwpForm.schema";
import { useAppSelector, useAppDispatch } from "@/lib/store/hooks";
import {
  selectTransactionDetails,
  selectTransactionRef,
  setTransactionDetails,
} from "@/lib/store/slices/electricity-bill-slice";
import { fetchTransactions } from "@/lib/api/electricityApi";
import {
  fetchStaticCards,
  initiatePaymentNewCard,
  initiatePaymentExistingCard,
  type Card,
} from "@/lib/api/card";
import CryptoJS from "crypto-js"
import { ChoseToPay } from "../../shared/_components/ChoseToPay";

type StepFormThreeProps = {
  currentStep: number;
  stepOneData: StepOneFormValues | null;
  stepTwoData: StepTwoFormValues | null;
  transactionDetails: any | null;
  onNextStep: (
    dataFromStepOne?: StepOneFormValues,
    dataFromStepTwo?: StepTwoFormValues
  ) => void;
};

const BrandBadge: React.FC<{ brand?: string; className?: string }> = ({
  brand,
  className = "w-6 h-6",
}) => {
  const b = (brand || "").toLowerCase();
  if (b.includes("visa")) return <SiVisa className={className + " text-[#1a1f71]"} aria-label="Visa" />;
  if (b.includes("mastercard") || b.includes("master card"))
    return <SiMastercard className={className + " text-[#EB001B]"} aria-label="Mastercard" />;
  if (b.includes("amex") || b.includes("american express"))
    return <SiAmericanexpress className={className + " text-[#2E77BC]"} aria-label="Amex" />;
  if (b.includes("discover"))
    return <SiDiscover className={className + " text-[#FF6000]"} aria-label="Discover" />;
  return <div className={`${className} rounded bg-gray-200`} aria-hidden />;
};

const detectBrandFromCardNumber = (num: string): string => {
  const normalized = (num || "").replace(/\s+/g, "");
  const resArr = creditCardType(normalized);
  if (resArr.length > 0) {
    const res = resArr[0];
    return res?.niceType || res?.type?.toUpperCase() || "Visa";
  }
  if (normalized.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(normalized)) return "Mastercard";
  if (/^3[47]/.test(normalized)) return "Amex";
  return "Visa";
};

export default function StepFormThree({
  currentStep,
  stepOneData,
  stepTwoData,
  transactionDetails: txFromParent,
  onNextStep,
}: StepFormThreeProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<StepThreeFormValues>({
    resolver: yupResolver(stepThreeFormSchema) as any,
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      mobileNumber: "",
      email: "",
      billingAddress: "",
      city: "",
      stateProvince: "",
      useNewCard: false,
      selectedCardId: null,
      cardNumber: undefined,
      expiry: "",
      cvv: undefined,
      nameOnCard: "",
    },
  });

  // 🔹 Enforce numeric-only + length on card fields
  const cardNumberRegister = register("cardNumber", {
    onChange: (e) => {
      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 16);
      setValue("cardNumber", digitsOnly, { shouldValidate: true });
    },
  });

  const cvvRegister = register("cvv", {
    onChange: (e) => {
      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 4);
      setValue("cvv", digitsOnly, { shouldValidate: true });
    },
  });

  const expiryRegister = register("expiry", {
    onChange: (e) => {
      let value = e.target.value.replace(/[^\d/]/g, "");

      // Auto-format MM/YY
      if (value.length === 1 && Number(value) > 1) {
        value = `0${value}`;
      }
      if (value.length === 2 && !value.includes("/")) {
        value = `${value}/`;
      }
      if (value.length > 5) {
        value = value.slice(0, 5);
      }

      setValue("expiry", value, { shouldValidate: true });
    },
  });

  const dispatch = useAppDispatch();
  const txFromStore = useAppSelector(selectTransactionDetails);
  const transactionDetails = txFromParent ?? txFromStore;

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const openAlert = (msg: string) => {
    setAlertMessage(msg);
    setAlertOpen(true);
  };

  const transactionRef = useAppSelector(selectTransactionRef);

  // Calculate finalTransactionRef early so it can be used throughout the component
  const finalTransactionRef = useMemo(() => {
    return (
      transactionRef ||
      (transactionDetails as any)?.transactionRef ||
      (transactionDetails as any)?.transaction_ref ||
      null
    );
  }, [transactionRef, transactionDetails]);

  useEffect(() => {
    if (currentStep !== 3) return;
    if (!session?.user?.token) return;
    if (transactionDetails) return;
    if (!transactionRef) return;

    (async () => {
      const res = await fetchTransactions(session.user.token as string, transactionRef);
      if (!res?.error) {
        dispatch(setTransactionDetails(res?.responseData?.[0] ?? null));
      }
    })();
  }, [currentStep, session, transactionRef, transactionDetails, dispatch]);

  // Amount & currency taken from server-calculated transaction details
  const { amountToPay, payCurrency } = useMemo(() => {
    const totalPayableGBP =
      (transactionDetails as any)?.totalPayableGBP ??
      (transactionDetails?.totalPayable
        ? Number(transactionDetails.amount)
        : undefined);

    const fallbackAmount =
      typeof totalPayableGBP === "number" && !Number.isNaN(totalPayableGBP)
        ? totalPayableGBP
        : Number((transactionDetails as any)?.amount ?? 0);

    return {
      amountToPay: Number(fallbackAmount || 0),
      payCurrency: "GBP",
    };
  }, [transactionDetails]);

  const useNewCard = watch("useNewCard");
  const selectedCardId = watch("selectedCardId");
  const watchedCardNumber = watch("cardNumber") || "";
  const watchedCvv = watch("cvv") || "";

  const newCardBrand = useMemo(
    () => (watchedCardNumber ? detectBrandFromCardNumber(watchedCardNumber) : undefined),
    [watchedCardNumber]
  );

  // Prefill profile only when step 3 is active
  useEffect(() => {
    if (currentStep !== 3) return;
    if (status === "loading") return;
    if (!session) return;

    (async () => {
      try {
        const response = await axiosInstance.post(
          `/users/fetch-profile`,
          { userId: (session as any)?.user?.userId },
          {
            headers: { Authorization: `Bearer ${(session as any)?.user?.token}` },
            validateStatus: () => true,
          }
        );
        const resData = response.data;
        if (!resData?.error && resData?.responseData?.length) {
          const u = resData.responseData[0];
          setValue("firstName", u.firstname || "");
          setValue("lastName", u.lastname || "");
          setValue("mobileNumber", u.mobile || "");
          setValue("email", u.email || "");
          setValue("billingAddress", u.addressone || "");
          setValue("city", u.city || "");
          setValue("stateProvince", u.country || "");
        }
      } catch (e) {
        console.error("fetch-profile failed", e);
      }
    })();
  }, [currentStep, session, status, setValue]);

  useEffect(() => {
    if (currentStep !== 3) return;
    if (!session) return;

    setCardsLoading(true);
    setCardsError(null);

    fetchStaticCards((session as any)?.user?.token)
      .then((d) => {
        // 🔴 If error → treat as “no saved cards, new card only”
        if (d.error) {
          setCards([]);
          setCardsError((d as any)?.response?.data?.details || "Failed to fetch saved cards.");
          // force "Use new card" selected
          setValue("useNewCard", true, { shouldValidate: true });
          setValue("selectedCardId", null, { shouldValidate: true });
          return;
        }

        const arr = Array.isArray(d.cards) ? d.cards : [];
        setCards(arr);

        if (arr.length > 0) {
          setValue("useNewCard", false, { shouldValidate: true });
          setValue("selectedCardId", arr[0].id, { shouldValidate: true });
          // Also update formData.cardId for ChoseToPay component
          setFormData((prev) => ({
            ...prev,
            cardId: arr[0].id,
          }));
        } else {
          // no cards → default to new card
          setValue("useNewCard", true, { shouldValidate: true });
          setValue("selectedCardId", null, { shouldValidate: true });
          setFormData((prev) => ({
            ...prev,
            cardId: "",
          }));
        }
      })
      .catch((err) => {
        // network/axios error
        setCards([]);
        setCardsError((err as any)?.response?.data?.details || "Failed to fetch cards");
        setValue("useNewCard", true, { shouldValidate: true });
        setValue("selectedCardId", null, { shouldValidate: true });
      })
      .finally(() => setCardsLoading(false));
  }, [currentStep, session, setValue]);

  const [formData, setFormData] = useState({
    mno: "",
    currency: "USD",
    mobileNumber: "",
    amount: "",
    countryCode: "",
    cardId: "" as string | "",   // 👈 string, not number
  });
  // Amount & currency (from previous steps if needed)
  const { amount, currency } = useMemo(() => {
    const a =
      (stepTwoData as any)?.amount ??
      (stepOneData as any)?.amount ??
      0;
    const c =
      (stepTwoData as any)?.currency ??
      (stepOneData as any)?.currency ??
      "GBP";
    return { amount: Number(a) || 0, currency: String(c) };
  }, [stepOneData, stepTwoData]);

  const onSubmit: SubmitHandler<StepThreeFormValues> = async (data) => {
    if (!session?.user) return;

    const userId = (session as any).user.userId as string;
    const token = (session as any).user.token as string;

    if (!finalTransactionRef) {
      alert("Missing transaction reference. Please go back to Step 2 and confirm again.");
      return;
    }

    if (!amountToPay || amountToPay <= 0) {
      alert("Unable to determine payable amount. Please go back to Step 2 and confirm again.");
      return;
    }

    try {
      // 👉 NEW CARD FLOW (transactionType: 2)
      if (data.useNewCard) {
        if (!data.cardNumber || !data.expiry || !data.cvv) {
          alert("Please enter full card details (number, expiry, CVV).");
          return;
        }

        // 🔍 check if this card already exists in saved cards
        const enteredNumber = (data.cardNumber || "").replace(/\s+/g, "");
        const existingSameCard = cards.find((c) => {
          const savedNum = (c.fullNumber || "").replace(/\s+/g, "");
          if (savedNum) {
            return savedNum === enteredNumber;
          }
          return enteredNumber.endsWith(c.last4);
        });

        if (existingSameCard) {
          openAlert(
            "This card is already saved. Please select it from your saved cards instead of adding it again."
          );
          setValue("useNewCard", false, { shouldValidate: true });
          setValue("selectedCardId", existingSameCard.id, { shouldValidate: true });
          return;
        }

        // ✅ Parse expiry "MM/YY" → expiryMonth + expiryYear (for API)
        const [mmStr, yyStr] = data.expiry.split("/");
        const expiryMonth = Number(mmStr);
        const expiryYear = yyStr.length === 2 ? Number(`20${yyStr}`) : Number(yyStr);

        const payload = {
          userId,
          amount: amountToPay,
          transactionType: 2,
          transactionRef: finalTransactionRef,
          currency: payCurrency,
          card: {
            cardNumber: enteredNumber,
            name_on_card:
              data.nameOnCard ||
              `${data.firstName || ""} ${data.lastName || ""}`.trim(),
            brand: newCardBrand,
            expiryMonth, // 👈 still sending month separately
            expiryYear,  // 👈 still sending year separately
            cvv: data.cvv,
          },
        };

        const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
        const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;

        const res = await initiatePaymentNewCard(token, encryptedPayload);

        // if (res?.error) {
        //   alert(res?.response?.data?.message || "Payment failed. Please try again.");
        //   return;
        // }

        router.push("/receipt");
        return;
      }

      // 👉 EXISTING SAVED CARD FLOW (transactionType: 3)
      const selectedId = data.selectedCardId;
      const selectedCard = cards.find((c) => c.id === selectedId);

      if (!selectedCard) {
        alert("Please select a saved card or choose 'Use a new card'.");
        return;
      }

      // Validate CVV is provided for saved card
      if (!data.cvv || data.cvv.trim().length < 3) {
        alert("Please enter the CVV for your selected card.");
        return;
      }

      const existingPayload = {
        userId,
        amount: amountToPay,
        transactionType: 2,
        transactionRef: finalTransactionRef,
        currency: payCurrency,
        card: {
          CardToken: selectedCard.token,
          paymentMethodId: selectedCard.id,
          cvv: data.cvv, // Include CVV for saved card
        },
      };

      const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
      const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(existingPayload), AES_KEY as string).toString() as string;

      const res = await initiatePaymentExistingCard(token, encryptedPayload);

      // if (res?.error) {
      //   alert(res?.response?.data?.message || "Payment failed. Please try again.");
      //   return;
      // }

      router.push("/receipt");
    } catch (err: any) {
      //alert(err?.response?.data?.message || "Payment failed. Please try again.");
    }
  };

  const SavedCardsUI = () => (
    <div className="w-full py-[10px] 2xl:px-[30px] lg:px-[20px] px-[15px] border border-[#B2B2B2] lg:rounded-[20px] rounded-[10px]">
      <h3 className="2xl:text-[24px] lg:text-[20px] text-[16px] font-semibold text-[#000] mb-[10px]">
        Select a card
      </h3>

      {cardsLoading && <p className="text-sm text-gray-500">Loading your cards…</p>}
      {/* {cardsError && <p className="text-sm text-red-500">{cardsError}</p>} */}

      {cards.length > 0 && !cardsError && cards.length > 0 && (
        <div className="flex flex-col gap-2">
          {cards.map((c) => {
            const value = c.id;
            return (
              <label
                key={c.id}
                className="flex items-center justify-between cursor-pointer transition-all py-2"
              >
                <div className="flex items-center gap-3 w-[90%]">
                  <BrandBadge brand={c.brand} />
                  <div>
                    <p className="text-[15px] md:text-[16px] font-medium">
                      {c.brand} •••• {c.last4}
                    </p>
                    <p className="text-xs text-[#666]">{c.nameOnCard}</p>
                  </div>
                </div>
                <input
                  type="radio"
                  className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-black"
                  value={value}
                  checked={!useNewCard && selectedCardId === value}
                  onChange={() => {
                    setValue("useNewCard", false, { shouldValidate: true });
                    setValue("selectedCardId", value, { shouldValidate: true });
                  }}
                />
              </label>
            );
          })}
        </div>
      )}

      {/* Use a new card */}
      <label className="flex items-center justify-between cursor-pointer transition-all py-2 mt-2">
        <div className="w-[90%]">
          <p className="text-[15px] md:text-[16px] font-medium">Use a new card</p>
        </div>
        <input
          type="radio"
          className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-black"
          checked={useNewCard}
          onChange={() => {
            setValue("useNewCard", true, { shouldValidate: true });
            setValue("selectedCardId", null, { shouldValidate: true });
          }}
        />
      </label>

      {!useNewCard && errors.selectedCardId && (
        <p className="text-red-500 text-sm">{errors.selectedCardId.message}</p>
      )}
    </div>
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Map cardId to selectedCardId for react-hook-form
    if (name === "cardId") {
      setFormData((prev) => ({
        ...prev,
        cardId: value,
      }));
      setValue("selectedCardId", value, { shouldValidate: true });
      setValue("useNewCard", false, { shouldValidate: true });
      // Clear CVV when card selection changes
      setValue("cvv", "", { shouldValidate: true });
    } else {
      setValue(name as keyof StepThreeFormValues, value, { shouldValidate: true });
    }
  };

  // Determine if Pay Now button should be disabled
  const isPayButtonDisabled = useMemo(() => {
    // If using new card, rely on form validation (errors object)
    if (useNewCard) {
      // Button disabled if form has errors or is submitting
      return isSubmitting || Object.keys(errors).length > 0;
    }
    
    // If using saved card:
    // - Button disabled if no card selected
    // - Button disabled if CVV is empty or invalid (less than 3 digits)
    if (!selectedCardId || selectedCardId === "" || selectedCardId === null) {
      return true;
    }
    
    const cvvValue = watchedCvv.trim();
    if (!cvvValue || cvvValue.length < 2 || cvvValue.length > 4 || !/^\d{2,4}$/.test(cvvValue)) {
      return true;
    }
    
    // Also check if form has other errors
    return isSubmitting || (Object.keys(errors).length > 0 && !errors.cvv);
  }, [useNewCard, selectedCardId, watchedCvv, isSubmitting, errors]);

  return (
    <>
      <form id="formStep3" onSubmit={handleSubmit(onSubmit)}>
        <div
          className="step-form lg:mt-0 mt-[60px] flex-col"
          style={{ display: currentStep === 3 ? "flex" : "none" }}
        >
          <div className="py-[17px] bg-[#fff] block">
            <h2 className="text-left text-[18px] text-[#000] font-semibold mb-4 px-4">
              Your Details
            </h2>
          </div>

          <div className="flex xl:flex-row flex-col xl:gap-0 gap-5 lg:mb-[0] mb-[70px]">
            {/* Left: Profile (read-only) */}
            <div className="xl:border-r border-[#B2B2B2] xl:w-1/2 lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] bg-white rounded-[10px] lg:rounded-[0]">
              <div className="mb-3">
                <div className="flex md:flex-row flex-col gap-3">
                  <div className="md:w-1/2 w-full">
                    <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                      First Name
                    </label>
                    <input
                      type="text"
                      {...register("firstName")}
                      placeholder="Enter name here"
                      readOnly
                      className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                    />
                    {errors.firstName && (
                      <p className="text-red-500 text-sm">{errors.firstName.message}</p>
                    )}
                  </div>
                  <div className="md:w-1/2 w-full">
                    <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                      Last Name
                    </label>
                    <input
                      type="text"
                      {...register("lastName")}
                      placeholder="Enter last name here"
                      readOnly
                      className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                    />
                    {errors.lastName && (
                      <p className="text-red-500 text-sm">{errors.lastName.message}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Mobile Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  {...register("mobileNumber")}
                  placeholder="Enter mobile number here"
                  readOnly
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                />
                {errors.mobileNumber && (
                  <p className="text-red-500 text-sm">{errors.mobileNumber.message}</p>
                )}
              </div>

              <div className="mb-3">
                <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Email Address
                </label>
                <input
                  type="email"
                  {...register("email")}
                  placeholder="Enter email here"
                  readOnly
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm">{errors.email.message}</p>
                )}
              </div>

              <div className="mb-3">
                <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Billing Address
                </label>
                <input
                  type="text"
                  {...register("billingAddress")}
                  placeholder="Enter billing address here"
                  readOnly
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                />
                {errors.billingAddress && (
                  <p className="text-red-500 text-sm">
                    {errors.billingAddress.message}
                  </p>
                )}
              </div>

              <div className="mb-3">
                <div className="flex sm:flex-row flex-col gap-3">
                  <div className="sm:w-1/2 w-full">
                    <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                      City
                    </label>
                    <input
                      type="text"
                      {...register("city")}
                      placeholder="Enter city"
                      readOnly
                      className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                    />
                    {errors.city && (
                      <p className="text-red-500 text-sm">{errors.city.message}</p>
                    )}
                  </div>
                  <div className="sm:w-1/2 w-full">
                    <label className="block mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                      State / Province
                    </label>
                    <input
                      type="text"
                      {...register("stateProvince")}
                      placeholder="Enter state/province"
                      readOnly
                      className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px]"
                    />
                    {errors.stateProvince && (
                      <p className="text-red-500 text-sm">
                        {errors.stateProvince.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Payment selection + new card form */}
            <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] bg-white rounded-[10px] lg:rounded-[0]">
             {/* <SavedCardsUI /> */}
             
              <ChoseToPay
                loadingCards={cardsLoading}
                cardsError={cardsError || ""}
                cards={cards}
                handleInputChange={handleInputChange}
                formData={formData}
                transactionType={2}
                transactionRef={finalTransactionRef || ""}
                onCardsRefresh={(updatedCards, selectedCardId) => {
                  // Update cards list
                  setCards(updatedCards);
                  
                  // Select the newly added card
                  if (selectedCardId) {
                    setFormData((prev) => ({
                      ...prev,
                      cardId: selectedCardId,
                    }));
                    // Also update react-hook-form if needed
                    setValue("selectedCardId", selectedCardId, { shouldValidate: true });
                  } else if (updatedCards.length > 0) {
                    // Fallback: select the last card in the list
                    const lastCardId = updatedCards[updatedCards.length - 1].id;
                    setFormData((prev) => ({
                      ...prev,
                      cardId: lastCardId,
                    }));
                    setValue("selectedCardId", lastCardId, { shouldValidate: true });
                  }
                }}
              />
              {/* New card inputs (visible only if useNewCard) */}
              
            </div>
          </div>
        </div>

        {currentStep === 3 && (
          <div className="2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
            <button
              type="submit"
              disabled={isPayButtonDisabled}
              className={`w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out ${
                isPayButtonDisabled
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#6634B1] hover:bg-[#EE34B1] cursor-pointer"
              }`}
            >
              {isSubmitting ? "Processing…" : "Pay now"}
            </button>
          </div>
        )}
      </form>

      <CustomAlert
        open={alertOpen}
        message={alertMessage}
        onClose={() => setAlertOpen(false)}
      />
    </>
  );
}
