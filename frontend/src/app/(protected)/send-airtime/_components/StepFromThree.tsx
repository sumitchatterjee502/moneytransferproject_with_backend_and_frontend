"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
    fetchStaticCards,
    initiatePaymentNewCard,
    initiatePaymentExistingCard,
    type Card,
} from "@/lib/api/card";
//import PaymentIcon from 'react-payment-icons/dist/PaymentIcon';
import { useSelector } from "react-redux";
import { SiVisa, SiMastercard, SiAmericanexpress, SiDiscover } from "react-icons/si";
import CryptoJS from "crypto-js"
import { ChoseToPay } from "@/app/(protected)/shared/_components/ChoseToPay";
interface StepThreeProps {
    currentStep: number;
    onNextStep: () => void;
    prevStep: () => void;
    step2Payload: {
        confirmDetails: {
            mno: string;
            currency: string;
            mobileNumber: string;
            countryCode: string;
            voucher: string;
            amount?: string;
        };
        amounts: any; // or type it properly
    } | null;
}
type NewCardErrors = {
    cardNumber?: string;
    cardHolder?: string;
    expiryMonth?: string;
    expiryYear?: string;
    cvv?: string;
};

const StepFromThree: React.FC<StepThreeProps> = ({
    currentStep,
    onNextStep,
    prevStep,
    step2Payload,
}) => {
    
    const router = useRouter();
    const { data: session } = useSession();
    const token = (session as any)?.user?.token ?? (session as any)?.token ?? undefined;
    const userId =
        (session as any)?.user?.id ??
        (session as any)?.user?.userId ??
        (session as any)?.user?.email ??
        undefined;

    const [formData, setFormData] = useState({
        mno: "",
        currency: "USD",
        mobileNumber: "",
        amount: "",
        countryCode: "",
        cardId: "" as string | "",   // 👈 string, not number
        cvv: "" as string,           // 👈 CVV for saved cards
    });
    const [newCardErrors, setNewCardErrors] = useState<NewCardErrors>({});
    const transactionRef = useSelector(
        (state: any) => state.airtimeBill.transactionRef
    );
    const [newCard, setNewCard] = useState({
        cardNumber: "",
        brand: "",
        expiryMonth: "",
        expiryYear: "",
        expiry: "",
        cvv: "",
        cardHolder: "",        // ⭐ NEW: Name on card
    });


    const [cards, setCards] = useState<Card[]>([]);
    const [loadingCards, setLoadingCards] = useState(false);
    const [cardsError, setCardsError] = useState<string | null>(null);

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const isNewCard = formData.cardId === "";

    useEffect(() => {
        if (currentStep !== 3) return;
        if (!step2Payload) return;

        const { confirmDetails, amounts } = step2Payload;

        setFormData((prev) => ({
            ...prev,
            mno: confirmDetails.mno || prev.mno,
            currency: confirmDetails.currency || prev.currency,
            countryCode: confirmDetails.countryCode || prev.countryCode,
            mobileNumber: confirmDetails.mobileNumber || prev.mobileNumber,
            // Make sure amount stays a string to match formData type
            amount: confirmDetails.amount?.toString() || prev.amount || "25",
        }));
    }, [currentStep, step2Payload]);

    const transactionDatafromCreate = useSelector(
        (state: any) => state.airtimeBill.createTransactioDetails
      );

    useEffect(() => {
        if (!token) return;
        if (currentStep !== 3) return;

        (async () => {
            try {
                setLoadingCards(true);
                setCardsError(null);

                const res = await fetchStaticCards(token);
                const list = res.cards || [];

                setCards(list);

                // optionally pre-select first card
                if (list.length && !formData.cardId) {
                    setFormData((prev) => ({
                        ...prev,
                        cardId: list[0].id,         // 👈 make sure cardId is string type
                    }));
                }
            } catch (err: any) {
                //setCardsError(err?.response?.data?.details || "Failed to load cards");
            } finally {
                setLoadingCards(false);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, currentStep]);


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
        
        setFormData((prev) => ({
            ...prev,
            [name]: name === "amount" ? Number(value) : value,
        }));
    };

    const handleNewCardChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
      ) => {
        const { name, value } = e.target;
      
        // ✅ Special handling for combined Expiry (MM/YY)
        if (name === "expiry") {
          // Allow only digits & "/"
          let cleaned = value.replace(/[^\d/]/g, "");
      
          // Auto-insert slash after 2 digits (MM → MM/)
          if (cleaned.length === 2 && newCard.expiry.length === 1) {
            cleaned += "/";
          }
      
          // Limit to 5 chars: "MM/YY"
          cleaned = cleaned.slice(0, 5);
      
          // Extract MM and YY
          const [mm, yy] = cleaned.split("/");
      
          let fullYear = "";
          if (yy && yy.length === 2) {
            fullYear = String(2000 + Number(yy)); // convert YY → YYYY
          }
      
          // 1️⃣ Update state
          setNewCard((prev) => ({
            ...prev,
            expiry: cleaned,
            expiryMonth: mm || "",
            expiryYear: fullYear || "",
          }));
      
          // 2️⃣ Live validation while typing
          setNewCardErrors((prev) => {
            const next: NewCardErrors = { ...prev };
            delete next.expiryMonth;
            delete next.expiryYear;
      
            // Only validate when we have at least MM
            if (mm && mm.length === 2) {
              const monthNum = Number(mm);
              if (monthNum < 1 || monthNum > 12) {
                next.expiryMonth = "Month must be between 01 and 12.";
              }
            }
      
            if (yy && yy.length === 2) {
              const yearNum = 2000 + Number(yy);
              const now = new Date();
              const currentYear = now.getFullYear();
              const currentMonth = now.getMonth() + 1;
      
              if (yearNum < currentYear) {
                next.expiryYear = "Card has expired.";
              } else if (yearNum === currentYear && mm && mm.length === 2) {
                const monthNum = Number(mm);
                if (monthNum < currentMonth) {
                  next.expiryYear = "Card has expired.";
                }
              }
            }
      
            return next;
          });
      
          return;
        }
      
        // 🔽 rest of your existing handleNewCardChange...
        let nextValue = value;
      
        if (name === "cardNumber" || name === "cvv") {
          nextValue = value.replace(/\D/g, "");
          if (name === "cardNumber") {
            nextValue = nextValue.slice(0, 16);
          }
          if (name === "cvv") {
            nextValue = nextValue.slice(0, 4);
          }
        }
      
        setNewCard((prev) => {
          const next = { ...prev, [name]: nextValue };
          if (name === "cardNumber") {
            next.brand = detectBrandFromCardNumber(nextValue);
          }
          return next;
        });
      
        setNewCardErrors((prev) => {
          const copy: NewCardErrors = { ...prev };
          if (name === "cardNumber") delete copy.cardNumber;
          if (name === "cardHolder") delete copy.cardHolder;
          if (name === "expiryMonth") delete copy.expiryMonth;
          if (name === "expiryYear") delete copy.expiryYear;
          if (name === "cvv") delete copy.cvv;
          return copy;
        });
      };
      



    const validateNewCard = (): NewCardErrors => {
        const errors: NewCardErrors = {};

        // 🔐 Card number: exactly 16 digits
        const normalized = (newCard.cardNumber || "").replace(/\s+/g, "");
        if (!normalized || normalized.length !== 16) {
            errors.cardNumber = "Card number must be exactly 16 digits.";
        }

        // Name on card (unchanged)
        const trimmedName = (newCard.cardHolder || "").trim();
        if (!trimmedName) {
            errors.cardHolder = "Name on card is required.";
        } else {
            const nameRegex = /^[A-Za-z]{2,}( [A-Za-z]{2,})+$/;
            if (!nameRegex.test(trimmedName)) {
                errors.cardHolder =
                    "Enter first name add space then last name (letters only)";
            }
        }

        // Expiry month/year (same as your code)
        const m = Number(newCard.expiryMonth);
        if (!m || m < 1 || m > 12) {
            errors.expiryMonth = "Enter a valid expiry month.";
        }

        const y = Number(newCard.expiryYear);
        const currentYear = new Date().getFullYear();
        if (!y || y < currentYear) {
            errors.expiryYear = "Enter a valid expiry year.";
        }

        // 🔐 CVV: 3–4 digits
        if (!newCard.cvv || newCard.cvv.length < 3 || newCard.cvv.length > 4) {
            errors.cvv = "CVV must be 3–4 digits.";
        }

        return errors;
    };


    // 🔁 Check if entered new card is already saved
    const isDuplicateSavedCard = (enteredNumber: string): boolean => {
        const normalizedNew = (enteredNumber || "").replace(/\s+/g, "");

        if (!normalizedNew) return false;

        return cards.some((c) => {
            const savedFull = (c as any).card_number || (c as any).cardNumber || "";
            const normalizedSaved = savedFull.replace(/\s+/g, "");

            // 1) If API gives full card number
            if (normalizedSaved && normalizedSaved === normalizedNew) return true;

            // 2) Fallback: compare last4 if we only have that
            const last4 = (c as any).last4;
            if (!normalizedSaved && last4 && normalizedNew.endsWith(String(last4))) {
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

        if (!transactionRef) {
            setSubmitError("Transaction reference missing.");
            return;
        }

        const amount = Number(formData.amount);
        if (Number.isNaN(amount) || amount <= 0) {
            setSubmitError("Please provide a valid amount.");
            return;
        }

        setSubmitting(true);
        try {
            let result: any;

            if (formData.cardId) {
                // ⭐ EXISTING CARD FLOW
                const selectedCard = cards.find((c) => c.id === formData.cardId);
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

                const payloadData = {
                    userId: String(userId),
                    amount,
                    transactionType: 1,
                    transactionRef: String(transactionRef),
                    currency: "GBP",
                    card: {
                        CardToken: selectedCard.token,
                        paymentMethodId: String(selectedCard.id),
                        cvv: formData.cvv, // Include CVV for saved card
                    },
                }
                console.log("request payload", JSON.stringify(payloadData));
                const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
                const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payloadData), AES_KEY as string).toString() as string;

                result = await initiatePaymentExistingCard(token, encryptedPayload);
            } else {
                // ⭐ NEW CARD FLOW
                const fieldErrors = validateNewCard();
                if (Object.keys(fieldErrors).length > 0) {
                    setNewCardErrors(fieldErrors);   // show per-field errors
                    setSubmitting(false);
                    return;
                }
                setNewCardErrors({}); // clear any old field errors

                // 🚫 Check if this card already exists in saved cards
                if (isDuplicateSavedCard(newCard.cardNumber)) {
                    setNewCardErrors((prev) => ({
                        ...prev,
                        cardNumber:
                            "This card is already saved. Please select it from your saved cards instead.",
                    }));
                    setSubmitting(false);
                    return;
                }

                const expiryMonth = Number(newCard.expiryMonth);
                const expiryYear = Number(newCard.expiryYear);
                const brand = newCard.brand || detectBrandFromCardNumber(newCard.cardNumber);

                const payloadData = {
                    userId: String(userId),
                    amount,
                    transactionType: 1,
                    transactionRef: String(transactionRef),
                    currency: "GBP",
                    card: {
                        cardNumber: newCard.cardNumber.replace(/\s+/g, ""),
                        brand,
                        expiryMonth,
                        expiryYear,
                        name_on_card: newCard.cardHolder,
                        cvv: newCard.cvv,
                    },
                }
                const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
                const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payloadData), AES_KEY as string).toString() as string;

                result = await initiatePaymentNewCard(token, encryptedPayload);
            }
            
            console.log("initiate-payment response:", result);

            // TODO: add success/failure handling like send-money flow if needed
            onNextStep?.();
            router.push("/receipt");
        } catch (err: any) {
            setSubmitError(err?.message || "Payment initiation failed.");
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };


    function detectBrandFromCardNumber(cc: string) {
        const n = cc.replace(/\s+/g, "");
        if (n.startsWith("4")) return "VISA";
        if (/^5[1-5]/.test(n)) return "Mastercard";
        if (/^3[47]/.test(n)) return "AMEX";
        return "UNKNOWN";
    }

    return (
        <>
            <form onSubmit={handleSubmit}>
                <div
                    id="formStep3"
                    className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5  2xl:mb-[50px] mb-[70px] lg:mt-0 mt-[60px]"
                    style={{ display: currentStep === 3 ? "block" : "none" }}
                >
                    <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
                        <span
                            onClick={prevStep}
                            className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer"
                        >
                            <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
                        </span>
                        <h2 className="text-center text-[18px] text-[#000] font-semibold">Payment Details</h2>
                    </div>

                    <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:pl-[50px] xl:pl-[15px] pl-[0] 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
                        Confirm Payment
                    </h2>

                    <div className="w-full flex xl:flex-row flex-col  lg:gap-[30px] gap-[0] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[0px]">
                        {/* LEFT: saved cards */}
                        <div className={`xl:border-r border-[#B2B2B2] xl:w-1/2 lg:w-full w-full lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] rounded-b-none bg-white lg:px-0 px-[10px]`}>
                            <div className="mb-3">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Selected MNO
                                </label>
                                <select
                                    className="w-full rounded-[10px] lg:p-[20px] md:p-[15px] p-[10px]  bg-[#E9E9E9] text-[#535353] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] focus:outline-none disabled:bg-[#E9E9E9]"
                                    value={formData.mno}
                                    disabled
                                >
                                    <option value={formData.mno}>{formData.mno}</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Mobile number
                                </label>
                                <div className="flex gap-2">
                                    <div className="flex items-center gap-[5px] lg:min-w-[115px] min-w-[100px] lg:p-[15px] md:p-[10px] p-[5px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]">
                                        <img src="images/ZW.png" alt="" />
                                        <span className="lg:text-[18px] md:text-[16px] text-[15px] text-[#000]">
                                            {formData.countryCode}
                                        </span>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Enter your number here"
                                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px]  md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-[#E9E9E9]"
                                        value={formData.mobileNumber}
                                        disabled
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-[10px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                  Amount in USD
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                   {formData.amount} USD
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-[10px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                    Value in GBP
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                {/* {transactionDatafromCreate?.totalValueInGBP.toFixed(2)} GBP */}
                                {typeof transactionDatafromCreate?.totalValueInGBP ===
                                    "number" &&
                                !isNaN(transactionDatafromCreate?.totalValueInGBP)
                                    ? `${transactionDatafromCreate?.totalValueInGBP.toFixed(
                                        2
                                    )} GBP`
                                    : "-"}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-[10px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                Fee
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                {/* {transactionDatafromCreate?.fee.toFixed(2)} GBP */}
                                {typeof transactionDatafromCreate?.fee === "number" &&
                                !isNaN(transactionDatafromCreate?.fee)
                                    ? `${transactionDatafromCreate?.fee.toFixed(2)} GBP`
                                    : "-"}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-[10px] lg:pt-[50px] pt-[20px] border-t border-[#B2B2B2] lg:mt-[30px] mt-[15px]">
                                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                                Total
                                </label>
                                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                                {/* {transactionDatafromCreate?.totalPayableGBP.toFixed(2)} GBP */}
                                {typeof transactionDatafromCreate?.totalPayableGBP ===
                                    "number" &&
                                !isNaN(transactionDatafromCreate?.totalPayableGBP)
                                    ? `${transactionDatafromCreate?.totalPayableGBP.toFixed(
                                        2
                                    )} GBP`
                                    : "-"}
                                </p>
                            </div>

                        </div>
                        
                        <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px]  lg:rounded-[0] rounded-[10px] bg-white">
                            

                           
                            <ChoseToPay 
                                loadingCards={loadingCards} 
                                cardsError={cardsError || ""} 
                                cards={cards} 
                                handleInputChange={handleInputChange} 
                                formData={formData} 
                                transactionType={1}
                                transactionRef={String(transactionRef)}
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
                            

                            <div className="flex flex-col divide-y">
                               

                                {/* Clear selection -> new card */}
                                {/* <label className="flex items-center justify-between cursor-pointer transition-all py-3">
                                    <div className="flex flex-col">
                                        <span className="font-medium">Use a new card</span>
                                        <span className="text-xs text-[#666]">Enter card details on the right</span>
                                    </div>
                                    <input
                                        type="radio"
                                        name="cardId"
                                        value=""
                                        onChange={() => setFormData((prev) => ({ ...prev, cardId: "" }))}
                                        checked={formData.cardId === ""}
                                        className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-black mt-1 cursor-pointer"
                                    />
                                </label> */}
                                
                                
                            </div>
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
        </>
    );
};

export default StepFromThree;
