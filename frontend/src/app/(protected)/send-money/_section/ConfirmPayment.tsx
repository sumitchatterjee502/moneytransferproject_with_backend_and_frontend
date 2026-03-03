"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAppSelector } from "@/lib/store/hooks";
import {
  fetchStaticCards,
  initiatePaymentNewCard,
  initiatePaymentExistingCard,
  type Card,
} from "@/lib/api/card";
import creditCardType from "credit-card-type";
import axios from "axios";

import type { StepOneFormValues } from "../_schemas/stepOneForm.schema";
import type { stepTwoFormValues } from "../_schemas/stepTwoForm.schema";
import { SiVisa, SiMastercard, SiAmericanexpress, SiDiscover } from "react-icons/si";
import CryptoJS from "crypto-js"
import { ChoseToPay } from "../../shared/_components/ChoseToPay";

type StepFormThreeProps = {
  currentStep: number;
  stepOneData: StepOneFormValues | null;
  stepTwoData: stepTwoFormValues | null;
  onNextStep: (d1?: StepOneFormValues, d2?: stepTwoFormValues) => void;
  calculatedMoney: string; // USD value
  fee: string;             // GBP
  total: string;           // GBP
  transactionId: string;
};
type NewCardErrors = {
  cardNumber?: string;
  cardHolder?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
};

const BrandBadge: React.FC<{ brand?: string; className?: string }> = ({ brand, className = "w-6 h-6" }) => {
  const b = (brand || "").toLowerCase();
  if (b.includes("visa")) return <SiVisa className={className + " text-[#1a1f71]"} aria-label="Visa" />;
  if (b.includes("mastercard") || b.includes("master card")) return <SiMastercard className={className + " text-[#EB001B]"} aria-label="Mastercard" />;
  if (b.includes("amex") || b.includes("american express")) return <SiAmericanexpress className={className + " text-[#2E77BC]"} aria-label="Amex" />;
  if (b.includes("discover")) return <SiDiscover className={className + " text-[#FF6000]"} aria-label="Discover" />;

  // 👇 NEW: when brand is just "card", still show a Visa icon (or any generic you like)
  if (b === "card") {
    return <SiVisa className={className + " text-[#1a1f71]"} aria-label="Card" />;
  }

  return <div className={`${className} rounded bg-gray-200`} aria-hidden />;
};


const ConfirmPayment: React.FC<StepFormThreeProps> = ({
  currentStep,
  total,
  stepOneData,
  stepTwoData,
  calculatedMoney,
  fee,
  onNextStep,
  transactionId
}) => {
  const router = useRouter();
  const { data: session } = useSession();

  const token = (session as any)?.user?.token ?? (session as any)?.token ?? undefined;
  const userId =
    (session as any)?.user?.id ??
    (session as any)?.user?.userId ??
    (session as any)?.user?.email ??
    undefined;

  // Optional: redux txn id if needed
  useAppSelector((s) => (s as any)?.sendMoney?.transactionId);

  // ---- Saved cards + selection
  const [cards, setCards] = useState<any[]>([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    cardId: "" as string,
    cvv: "" as string, // CVV for saved cards
  });
  const isNewCard = formData.cardId === "";

  // new card
  const [newCard, setNewCard] = useState({
    cardNumber: "",
    brand: "",
    expiry: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
    cardHolder: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [newCardErrors, setNewCardErrors] = useState<NewCardErrors>({});
  // Amounts
  const amountToCharge = useMemo(() => {
    const n = Number(total);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [total]);

  // NEW: Purchase Value (GBP) from step one
  const purchaseValueGBP = useMemo(() => {
    // try common field names safely
    const raw =
      (stepOneData as any)?.sender ??
      (stepOneData as any)?.youSend ??
      (stepOneData as any)?.amount ??
      0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }, [stepOneData]);

  // Add state for card check API
  const [checkingCard, setCheckingCard] = useState(false);
  const [cardCheckError, setCardCheckError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || currentStep !== 3) return;
  
    (async () => {
      try {
        setLoadingCards(true);
        setCardsError(null);
  
        const res = await fetchStaticCards(token);
        // 🔴 If API returns error: true → treat as “no saved cards, use new card”
        if ((res as any).error) {
          setCards([]);
          setCardsError(
            res.message || "Failed to load your saved cards. Please use a new card."
          );
          setFormData((prev) => ({
            ...prev,
            cardId: "", // 👉 force 'Use a new card'
          }));
          return;
        }
  
        const list = res.cards || [];
        setCards(list);

        if (list.length > 0) {
          setFormData((prev) => ({
            ...prev,
            cardId: list[0].id, // first saved card selected
          }));
        } else {
          setFormData((prev) => ({
            ...prev,
            cardId: "", // no cards → new card
          }));
        }
      } catch (err: any) {
        setCards([]);
        //setCardsError(err?.response?.data?.details || "Failed to load cards");
        setFormData((prev) => ({
          ...prev,
          cardId: "", // 👉 fall back to new card
        }));
      } finally {
        setLoadingCards(false);
      }
    })();
  }, [token, currentStep]);
  

  useEffect(() => {
    console.log("StepTwo data in ConfirmPayment →", stepTwoData);
  }, [stepTwoData]);
  


  // Handle input changes for card selection and CVV
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    
    // Handle CVV separately - only allow digits, max 4
    if (name === "cvv") {
      const cvvValue = value.replace(/\D/g, "").slice(0, 4);
      setFormData((prev) => ({
        ...prev,
        cvv: cvvValue,
      }));
      return;
    }
    
    // Handle cardId - also clear CVV when card changes
    if (name === "cardId") {
      setFormData((prev) => ({
        ...prev,
        cardId: value,
        cvv: "", // Clear CVV when card selection changes
      }));
      return;
    }
  };

  // Add function to check if card exists
  const checkCardExists = async (cardNumber: string) => {
    if (!token || cardNumber.length !== 16) return;
    
    try {
      setCheckingCard(true);
      // Clear previous error when checking
      setNewCardErrors((prev) => {
        const updated = { ...prev };
        delete updated.cardNumber;
        return updated;
      });
      
      const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";
      const url = `${base}/api/v1/users/check-card-exist`;
      
      const response = await axios.post(
        url,
        {
          bin_number: cardNumber,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );
      
      // Handle response - check if error is true
      if (response.data?.error === true) {
        const errorMessage = response.data?.message || "Card is not allowed for this transaction";
        setNewCardErrors((prev) => ({
          ...prev,
          cardNumber: errorMessage,
        }));
      } else {
        // If no error, clear any previous error
        setNewCardErrors((prev) => {
          const updated = { ...prev };
          delete updated.cardNumber;
          return updated;
        });
      }
      
    } catch (error: any) {
      console.error("Error checking card:", error);
      // Handle network errors or other exceptions
      const errorMessage = error?.response?.data?.message || "Failed to check card";
      setNewCardErrors((prev) => ({
        ...prev,
        cardNumber: errorMessage,
      }));
    } finally {
      setCheckingCard(false);
    }
  };

  const handleNewCardChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
  
    // 1) Update card state
    setNewCard((prev) => {
      const next = { ...prev };
  
      if (name === "cardNumber") {
        // digits only, max 16
        let digitsOnly = value.replace(/\D/g, "");
        digitsOnly = digitsOnly.slice(0, 16);
        next.cardNumber = digitsOnly;
  
        const brand = detectBrandFromCardNumber(digitsOnly);
        next.brand = brand;
        
        // Call API when card number reaches 16 digits
        if (digitsOnly.length === 16) {
          checkCardExists(digitsOnly);
        }
        
      } else if (name === "expiry") {
        // digits only
        let digitsOnly = value.replace(/\D/g, "");
        if (digitsOnly.length > 4) {
          digitsOnly = digitsOnly.slice(0, 4);
        }
  
        // format to MM/YY
        let formatted = digitsOnly;
        if (digitsOnly.length >= 3) {
          formatted = digitsOnly.slice(0, 2) + "/" + digitsOnly.slice(2);
        }
  
        next.expiry = formatted;
  
        const [mm, yyRaw] = formatted.split("/");
  
        if (mm && mm.length === 2 && /^\d{2}$/.test(mm)) {
          next.expiryMonth = mm;
        } else {
          next.expiryMonth = "";
        }
  
        if (yyRaw && /^\d{2}$/.test(yyRaw)) {
          const yyNum = Number(yyRaw);
          const fullYear = 2000 + yyNum; // "25" -> 2025
          next.expiryYear = String(fullYear);
        } else {
          next.expiryYear = "";
        }
      } else if (name === "cvv") {
        // digits only, max 4
        let digitsOnly = value.replace(/\D/g, "");
        digitsOnly = digitsOnly.slice(0, 4);
        next.cvv = digitsOnly;
      } else {
        // cardHolder etc.
        next[name as keyof typeof prev] = value as any;
      }
  
      return next;
    });
  
    // 2) Live validation + clearing errors
    setNewCardErrors((prev) => {
      const copy: NewCardErrors = { ...prev };
  
      if (name === "cardNumber") {
        delete copy.cardNumber;
      }
  
      if (name === "cardHolder") {
        delete copy.cardHolder;
      }
  
      if (name === "cvv") {
        delete copy.cvv;
      }
  
      if (name === "expiry") {
        // clear previous expiry errors
        delete copy.expiryMonth;
        delete copy.expiryYear;
  
        // validate from raw value
        let digitsOnly = value.replace(/\D/g, "");
        if (digitsOnly.length > 4) {
          digitsOnly = digitsOnly.slice(0, 4);
        }
  
        let formatted = digitsOnly;
        if (digitsOnly.length >= 3) {
          formatted = digitsOnly.slice(0, 2) + "/" + digitsOnly.slice(2);
        }
  
        const [mm, yyRaw] = formatted.split("/");
  
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1; // 1–12
  
        if (mm && yyRaw) {
          const monthNum = Number(mm);
          let yearNum: number | null = null;
  
          if (/^\d{2}$/.test(yyRaw)) {
            const yy = Number(yyRaw);
            yearNum = 2000 + yy;
          }
  
          // month check
          if (!monthNum || monthNum < 1 || monthNum > 12) {
            copy.expiryMonth = "Enter a valid expiry month (01–12).";
          }
  
          // year check
          if (!yearNum || yearNum < currentYear) {
            copy.expiryYear = "Enter a valid expiry year (not in the past).";
          } else if (!copy.expiryMonth) {
            // if same year, month must be >= current month
            if (yearNum === currentYear && monthNum < currentMonth) {
              copy.expiryMonth = "Card expiry must be in the future.";
            }
          }
        }
      }
  
      return copy;
    });
  };
  





  const detectBrandFromCardNumber = (cc: string) => {
    const normalized = (cc || "").replace(/\s+/g, "");

    if (!normalized) return "card";

    const matches = creditCardType(normalized);
    const res = matches[0];

    if (res) {
      // e.g. res.niceType: "Visa", "Mastercard"
      return res.niceType || res.type || "card";
    }

    // 🔹 fallback if library can't detect
    if (normalized.startsWith("4")) return "Visa";
    if (/^5[1-5]/.test(normalized)) return "Mastercard";
    if (/^3[47]/.test(normalized)) return "Amex";
    if (/^6(011|5)/.test(normalized)) return "Discover";

    // generic brand to still show an icon
    return "card";
  };

  const validateNewCard = (): NewCardErrors => {
    const errors: NewCardErrors = {};

    // Card number
    const normalizedNumber = (newCard.cardNumber || "").replace(/\s+/g, "");
    if (!/^\d{16}$/.test(normalizedNumber)) {
      errors.cardNumber = "Card number must be a 16-digit number.";
    }

    // Name on card
    const nameRegex = /^[A-Za-z]{2,}( [A-Za-z]{2,})+$/;
    const trimmedName = (newCard.cardHolder || "").trim();
    if (!trimmedName) {
      errors.cardHolder = "Name on card is required.";
    } else if (!nameRegex.test(trimmedName)) {
      errors.cardHolder =
        "Enter first name add space then last name (letters only)";
    }

    // Expiry month + year
    const m = Number(newCard.expiryMonth);
    const y = Number(newCard.expiryYear);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1–12

    if (!m || m < 1 || m > 12) {
      errors.expiryMonth = "Enter a valid expiry month (01–12).";
    }

    if (!y || y < currentYear) {
      errors.expiryYear = "Enter a valid expiry year (not in the past).";
    } else if (!errors.expiryMonth) {
      // Only do this check if month itself is valid
      if (y === currentYear && m < currentMonth) {
        errors.expiryMonth = "Card expiry must be in the future.";
      }
    }

    // CVV
    if (!newCard.cvv || newCard.cvv.length < 3 || newCard.cvv.length > 4) {
      errors.cvv = "Enter a valid CVV.";
    }

    return errors;
  };


  // Check if entered new card is already saved
  const isDuplicateSavedCard = (enteredNumber: string): boolean => {
    const normalizedNew = (enteredNumber || "").replace(/\s+/g, "");

    if (!normalizedNew) return false;

    return cards.some((c) => {
      const savedFull =
        (c.card_number || c.cardNumber || "").replace(/\s+/g, "");

      // 1) If API gives full card number
      if (savedFull && savedFull === normalizedNew) return true;

      // 2) Fallback: compare last4 if we only have that
      if (!savedFull && c.last4 && normalizedNew.endsWith(String(c.last4))) {
        return true;
      }

      return false;
    });
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!userId) {
      setSubmitError("User id not found in session.");
      return;
    }
    if (!amountToCharge) {
      setSubmitError("Invalid amount.");
      return;
    }

    setSubmitting(true);
    try {
      let result: any;

      if (formData.cardId) {
        // ✅ Existing card
        const selectedCard = cards.find(
          (c) => String(c.id) === String(formData.cardId)
        );

        if (!selectedCard) {
          setSubmitError("Please select a valid saved card.");
          setSubmitting(false);
          return;
        }

        // Validate CVV is provided for saved card
        if (!formData.cvv || formData.cvv.trim().length < 3 || !/^\d{3,4}$/.test(formData.cvv)) {
          setSubmitError("Please enter a valid CVV (3-4 digits) for your selected card.");
          setSubmitting(false);
          return;
        }

        const payload = {
          userId: String(userId),
          amount: amountToCharge,
          transactionType: 3,
          transactionRef: transactionId,
          currency: "GBP",
          card: {
            CardToken: selectedCard.token,
            paymentMethodId: String(selectedCard.id),
            cvv: formData.cvv, // Include CVV for saved card
          },
        };

        console.log("Existing card payload →", payload);
        const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
        const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;
        result = await initiatePaymentExistingCard(token, encryptedPayload);
      } else {
        // ✅ New card
        const fieldErrors = validateNewCard();
        if (Object.keys(fieldErrors).length > 0) {
          setNewCardErrors(fieldErrors);   // 👈 show per-field errors
          setSubmitting(false);
          return;
        }
        setNewCardErrors({}); // clear old errors if any

        // 🔹 NEW: check if this card already exists in saved cards
        if (isDuplicateSavedCard(newCard.cardNumber)) {
          setNewCardErrors({
            cardNumber:
              "This card is already saved. Please select it from your saved cards instead.",
          });
          setSubmitting(false);
          return;
        }

        const brand =
          newCard.brand?.trim() || detectBrandFromCardNumber(newCard.cardNumber);

        const newCardPayload = {
          userId: String(userId),
          amount: amountToCharge,
          transactionType: 3,
          transactionRef: transactionId,
          currency: "GBP",
          card: {
            cardNumber: newCard.cardNumber.replace(/\s+/g, ""),
            brand,
            expiryMonth: Number(newCard.expiryMonth),
            expiryYear: Number(newCard.expiryYear),
            name_on_card: newCard.cardHolder,
            cvv: newCard.cvv,
          },
        };

        console.log("New card payload →", newCardPayload);
        const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
        const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(newCardPayload), AES_KEY as string).toString() as string;
        result = await initiatePaymentNewCard(token, encryptedPayload);
      }



      console.log("Payment response:", JSON.stringify(result, null, 2));

      // Extract transaction reference from response (try multiple paths)
      const txRef =
        result?.responseData?.resource?.transactionReference ??
        result?.responseData?.resource?.transactionRef ??
        result?.responseData?.transactionReference ??
        result?.responseData?.transactionRef ??
        result?.responseData?.txnId ??
        result?.transactionReference ??
        result?.transactionRef ??
        result?.txnId ??
        transactionId; // Fallback to prop transactionId

      // Always redirect to receipt with transactionId/transactionRef
      // The receipt will fetch and display the transaction status (success/failure)
      if (!txRef && !transactionId) {
        setSubmitError("Transaction reference missing. Please contact support.");
        setSubmitting(false);
        return;
      }

      // Use transactionId from props if txRef not available in response
      const finalTxRef = txRef || transactionId;

      // (optional: keep for stepper)
      onNextStep?.(stepOneData ?? undefined, stepTwoData ?? undefined);

      // ✅ Always go to receipt (receipt will show success/failure status)
      router.push(`/send-money/receipt?txnId=${encodeURIComponent(finalTxRef)}`);
    } catch (err: any) {
      setSubmitError(err?.message || "Payment initiation failed.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <form id="moneyStep3" onSubmit={handleSubmit}>
      <div className="step-form lg:mt-0 mt-[60px]" style={{ display: currentStep === 3 ? "block" : "none" }}>
        

        <div className="flex xl:flex-row flex-col xl:gap-0 gap-5 lg:mb-[0] mb-[70px]">
          {/* LEFT */}
          <div className="xl:w-1/2  lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
            {/* Name */}
            <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
              <h2 className="text-center text-[18px] text-[#000] font-semibold">Confirm Details</h2>
            </div>

            <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:pl-[0px] lg:pl-[15px] pl-[0] 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
              Confirm Details
            </h2>
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Name
              </label>
              <input
                type="text"
                disabled
                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-[#E9E9E9]"
                defaultValue={[stepTwoData?.firstName, stepTwoData?.lastName].filter(Boolean).join(" ")}
              />
            </div>

            {/* City */}
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                City
              </label>
              <input
                type="text"
                disabled
                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-[#E9E9E9]"
                defaultValue={stepTwoData?.city || ""}
              />
            </div>

            {/* Mobile */}
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Mobile number
              </label>
              <div className="flex gap-2">
                <div className="flex items-center gap-[5px] lg:min-w-[115px] min-w-[100px] lg:p-[15px] md:p-[10px] p-[5px] border border-[#B2B2B2] rounded-[10px] lg:h-[66px] md:h-[58px] sm:h-[50px]">
                  <img src="/images/ZW.png" alt="ZW" className="w-6 h-4 object-cover rounded-[2px]" />
                  <span className="lg:text-[18px] md:text-[16px] text-[15px] text-[#000]">+263</span>
                </div>
                <input
                  type="text"
                  disabled
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-[#E9E9E9]"
                  defaultValue={stepTwoData?.mobile || ""}
                />
              </div>

              <div className="w-full lg:py-0 py-[10px] bg-white lg:mt-[30px] mt-[0]">
                  <div className="flex flex-col md:gap-[20px] gap-[10px]">
                    <div className="grid grid-cols-2 gap-[10px]">
                      <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">Value</label>
                      <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                        {Number(stepTwoData?.amount || 0).toFixed(2)} USD
                      </p>
                    </div>

                    {/* NEW: Purchase Value row */}
                    <div className="grid grid-cols-2 gap-[10px]">
                      <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">Purchase Value</label>
                      <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                        {purchaseValueGBP.toFixed(2)} GBP
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-[10px]">
                      <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">Platform Fees</label>
                      <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                        {Number(fee || 0).toFixed(2)} GBP
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-[10px] lg:pt-[20px] border-t border-[#B2B2B2] lg:mt-[20px]">
                      <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">Total</label>
                      <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                        {Number(total || 0).toFixed(2)} GBP
                      </p>
                    </div>
                  </div>
                </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
            <ChoseToPay 
              loadingCards={loadingCards} 
              cardsError={cardsError || ""} 
              cards={cards} 
              handleInputChange={handleInputChange} 
              formData={formData} 
              transactionType={3}
              transactionRef={transactionId}
              onCardsRefresh={(updatedCards, selectedCardId) => {
                // Update cards list
                setCards(updatedCards);
                
                // Select the newly added card (last card or specified card)
                if (selectedCardId) {
                  setFormData((prev) => ({
                    ...prev,
                    cardId: selectedCardId,
                  }));
                } else if (updatedCards.length > 0) {
                  // Fallback: select the last card in the list
                  setFormData((prev) => ({
                    ...prev,
                    cardId: updatedCards[updatedCards.length - 1].id,
                  }));
                }
              }}
            />
          </div>
        </div>
      </div>

      {submitError && <div className="px-6 text-sm text-red-600 mb-3">{submitError}</div>}

      {currentStep === 3 && (
        <div className="2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
          <button
            type="submit"
            className="cursor-pointer w-full bg-[#6634B1] text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center hover:bg-[#EE34B1] transition-all duration-300 ease-in-out"
            id="nextBtn"
            disabled={submitting || loadingCards}
          >
            {submitting ? "Processing…" : "Pay now"}
          </button>
        </div>
      )}
    </form>
  );
};

export default ConfirmPayment;

