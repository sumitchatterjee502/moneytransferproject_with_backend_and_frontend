"use client";

import Link from "next/link"
import { SiAmericanexpress, SiDiscover, SiMastercard, SiVisa } from "react-icons/si";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { saveCardDetails, fetchStaticCards, deleteCard } from "@/lib/api/card";

// Type definitions
type NewCardErrors = {
    cardNumber?: string;
    cardHolder?: string;
    expiryMonth?: string;
    expiryYear?: string;
    cvv?: string;
};

type NewCardState = {
    cardNumber: string;
    brand: string;
    expiryMonth: string;
    expiryYear: string;
    expiry: string;
    cvv: string;
    cardHolder: string;
    transactionType: number;
    transactionRef: string;
};

const BrandBadge: React.FC<{ brand?: string; className?: string }> = ({ brand, className = "w-6 h-6" }) => {
    const b = (brand || "").toLowerCase();

    if (b.includes("visa")) {
        return <SiVisa className={className + " text-[#1a1f71]"} aria-label="Visa" />;
    }
    if (b.includes("mastercard") || b.includes("master card")) {
        return <SiMastercard className={className + " text-[#EB001B]"} aria-label="Mastercard" />;
    }
    if (b.includes("amex") || b.includes("american express")) {
        return <SiAmericanexpress className={className + " text-[#2E77BC]"} aria-label="Amex" />;
    }
    if (b.includes("discover")) {
        return <SiDiscover className={className + " text-[#FF6000]"} aria-label="Discover" />;
    }
    // fallback
    return <div className={`${className} rounded bg-gray-200`} aria-hidden />;
};

// Detect card brand from card number
const detectBrandFromCardNumber = (cc: string): string => {
    const n = (cc || "").replace(/\s+/g, "");
    if (n.startsWith("4")) return "VISA";
    if (/^5[1-5]/.test(n)) return "Mastercard";
    if (/^3[47]/.test(n)) return "AMEX";
    if (/^6(?:011|5)/.test(n)) return "Discover";
    return "UNKNOWN";
};

// Add Card Modal Component
const AddCardModal: React.FC<{ 
    isOpen: boolean; 
    onClose: () => void;
    cards: any[];
    onCardAdded?: () => void;
    onCardsRefresh?: (updatedCards: any[], selectedCardId?: string) => void;
    transactionType: number;
    transactionRef: string;
}> = ({ isOpen, onClose, cards, onCardAdded, onCardsRefresh, transactionType, transactionRef }) => {
    const { data: session } = useSession();
    const token = (session as any)?.user?.token ?? (session as any)?.token ?? undefined;

    const [newCard, setNewCard] = useState<NewCardState>({
        cardNumber: "",
        brand: "",
        expiryMonth: "",
        expiryYear: "",
        expiry: "",
        cvv: "",
        cardHolder: "",
        transactionType: transactionType,
        transactionRef: transactionRef,
    });

    const [newCardErrors, setNewCardErrors] = useState<NewCardErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
            // Reset form when opening
            // Ensure transactionRef is valid (not null, not "null" string)
            const validTransactionRef = transactionRef && transactionRef !== "null" ? transactionRef : "";
            setNewCard({
                cardNumber: "",
                brand: "",
                expiryMonth: "",
                expiryYear: "",
                expiry: "",
                cvv: "",
                cardHolder: "",
                transactionType: transactionType,
                transactionRef: validTransactionRef,
            });
            setNewCardErrors({});
            setSubmitError(null);
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen, transactionType, transactionRef]);

    if (!isOpen) return null;

    // Handle card form input changes
    const handleNewCardChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setSubmitError(null);

        // Special handling for combined Expiry (MM/YY)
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

            // Update state
            setNewCard((prev) => ({
                ...prev,
                expiry: cleaned,
                expiryMonth: mm || "",
                expiryYear: fullYear || "",
            }));

            // Live validation while typing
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

        // Handle other fields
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

        // Clear errors for this field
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

    // Validate new card form
    const validateNewCard = (): NewCardErrors => {
        const errors: NewCardErrors = {};

        // 🔐 Card number: exactly 16 digits
        const normalized = (newCard.cardNumber || "").replace(/\s+/g, "");
        if (!normalized || normalized.length !== 16) {
            errors.cardNumber = "Card number must be exactly 16 digits.";
        }

        // Name on card (matching StepFromThree exactly)
        const trimmedName = (newCard.cardHolder || "").trim();
        if (!trimmedName) {
            errors.cardHolder = "Name on card is required.";
        } else {
            const nameRegex = /^[A-Za-z]{2,}( [A-Za-z]{2,})+$/;
            if (!nameRegex.test(trimmedName)) {
                errors.cardHolder = "Enter first name add space then last name (letters only)";
            }
        }

        // Expiry month/year (matching StepFromThree exactly)
        // Check if expiry field is empty or incomplete
        if (!newCard.expiry || !newCard.expiryMonth || !newCard.expiryYear) {
            if (!newCard.expiryMonth) {
                errors.expiryMonth = "Enter a valid expiry month.";
            }
            if (!newCard.expiryYear) {
                errors.expiryYear = "Enter a valid expiry year.";
            }
        } else {
            const m = Number(newCard.expiryMonth);
            if (!m || m < 1 || m > 12) {
                errors.expiryMonth = "Enter a valid expiry month.";
            }

            const y = Number(newCard.expiryYear);
            const currentYear = new Date().getFullYear();
            if (!y || y < currentYear) {
                errors.expiryYear = "Enter a valid expiry year.";
            }
        }

        // 🔐 CVV: 3–4 digits
        if (!newCard.cvv || newCard.cvv.length < 3 || newCard.cvv.length > 4) {
            errors.cvv = "CVV must be 3–4 digits.";
        }

        return errors;
    };

    // Check if entered new card is already saved
    const isDuplicateSavedCard = (enteredNumber: string): boolean => {
        const normalizedNew = (enteredNumber || "").replace(/\s+/g, "");

        if (!normalizedNew) return false;

        return cards.some((c) => {
            const savedFull = (c as any).card_number || (c as any).cardNumber || "";
            const normalizedSaved = savedFull.replace(/\s+/g, "");

            // If API gives full card number
            if (normalizedSaved && normalizedSaved === normalizedNew) return true;

            // Fallback: compare last4 if we only have that
            const last4 = (c as any).last4;
            if (!normalizedSaved && last4 && normalizedNew.endsWith(String(last4))) {
                return true;
            }

            return false;
        });
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setSubmitError(null);
        setIsSubmitting(true);

        
        // Validate form first
        const fieldErrors = validateNewCard();
        
        // If there are validation errors, set them and stop
        if (Object.keys(fieldErrors).length > 0) {
            setNewCardErrors(fieldErrors);
            setIsSubmitting(false);
            return;
        }

        // Clear any old field errors if validation passes
        setNewCardErrors({});

        // Check for duplicate card
        if (isDuplicateSavedCard(newCard.cardNumber)) {
            setNewCardErrors({
                cardNumber: "This card is already saved. Please select it from your saved cards instead.",
            });
            setIsSubmitting(false);
            return;
        }

        // If validation passes and no duplicates, save the card
        try {
            if (!token) {
                setSubmitError("Authentication required. Please log in again.");
                setIsSubmitting(false);
                return;
            }

            // Ensure transactionRef is valid (not null, not "null" string, not empty)
            const validTransactionRef = transactionRef && transactionRef !== "null" && transactionRef.trim() !== "" 
                ? transactionRef 
                : newCard.transactionRef && newCard.transactionRef !== "null" && newCard.transactionRef.trim() !== ""
                ? newCard.transactionRef
                : "";
            
            if (!validTransactionRef) {
                setSubmitError("Transaction reference is missing. Please go back and try again.");
                setIsSubmitting(false);
                return;
            }

            // Prepare payload matching the API requirements
            const payload = {
                brand: newCard.brand || detectBrandFromCardNumber(newCard.cardNumber),
                cardHolder: newCard.cardHolder,
                cardNumber: newCard.cardNumber.replace(/\s+/g, ""),
                cvv: newCard.cvv,
                expiry: newCard.expiry,
                expiryMonth: newCard.expiryMonth,
                expiryYear: newCard.expiryYear,
                transactionRef: validTransactionRef,
                transactionType: String(transactionType),
            };

            const result = await saveCardDetails(token, payload);

            if (result.error) {
                setSubmitError(result.message || "Failed to save card. Please try again.");
                setIsSubmitting(false);
                return;
            }

            // Success - fetch updated cards list and select the newly added card
            try {
                const updatedCardsResponse = await fetchStaticCards(token);
                const updatedCards = updatedCardsResponse.cards || [];
                
                // Find the newly added card (last card in the list, or match by card number)
                const savedCardNumber = newCard.cardNumber.replace(/\s+/g, "");
                const newlyAddedCard = updatedCards.find((card: any) => {
                    const cardNum = (card.fullNumber || "").replace(/\s+/g, "");
                    return cardNum === savedCardNumber || cardNum.endsWith(savedCardNumber.slice(-4));
                }) || updatedCards[updatedCards.length - 1]; // Fallback to last card if not found
                
                // Pass updated cards and newly added card ID to parent component
                if (onCardsRefresh) {
                    onCardsRefresh(updatedCards, newlyAddedCard?.id);
                }
                
                // Also call the general callback if provided
                if (onCardAdded) {
                    onCardAdded();
                }
            } catch (refreshError: any) {
                console.error("Failed to refresh cards:", refreshError);
                // Still close modal even if refresh fails
                if (onCardAdded) {
                    onCardAdded();
                }
            }
            
            // Reset form and close modal
            const resetTransactionRef = transactionRef && transactionRef !== "null" ? transactionRef : "";
            setNewCard({
                cardNumber: "",
                brand: "",
                expiryMonth: "",
                expiryYear: "",
                expiry: "",
                cvv: "",
                cardHolder: "",
                transactionType: transactionType,
                transactionRef: resetTransactionRef,
            });
            setNewCardErrors({});
            onClose();
        } catch (error: any) {
            setSubmitError(error?.message || "An error occurred while saving the card.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            <div
                className="absolute inset-0 bg-black/40"
                onClick={onClose}
            />
            <div className="relative bg-white w-[95%] max-w-md rounded-xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
                <button
                    className="absolute top-3 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none z-10"
                    aria-label="Close"
                    onClick={onClose}
                >
                    ×
                </button>

                <h2 className="text-xl font-semibold text-gray-900 mb-4">Add New Card</h2>
                
                {submitError && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">{submitError}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate action="#" method="post">
                    <div className="mb-3">
                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                            Card Number
                        </label>
                        <div className="relative">
                            <input
                                name="cardNumber"
                                value={newCard.cardNumber}
                                onChange={handleNewCardChange}
                                type="tel"
                                inputMode="numeric"
                                maxLength={16}
                                placeholder="1234 5678 9012 3456"
                                className={`w-full lg:p-[20px] md:p-[15px] p-[10px] pr-[60px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${
                                    newCardErrors.cardNumber ? "border-red-500" : "border-[#B2B2B2]"
                                }`}
                            />
                            {newCard.cardNumber && (
                                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                                    <BrandBadge
                                        brand={detectBrandFromCardNumber(newCard.cardNumber)}
                                        className="w-8 h-8"
                                    />
                                </div>
                            )}
                        </div>
                        {newCardErrors.cardNumber && (
                            <p className="mt-1 text-sm text-red-600">{newCardErrors.cardNumber}</p>
                        )}
                    </div>

                    <div className="mb-3">
                        <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                            Name on card
                        </label>
                        <input
                            name="cardHolder"
                            value={newCard.cardHolder}
                            onChange={handleNewCardChange}
                            type="text"
                            placeholder="John Doe"
                            className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${
                                newCardErrors.cardHolder ? "border-red-500" : "border-[#B2B2B2]"
                            }`}
                        />
                        {newCardErrors.cardHolder && (
                            <p className="mt-1 text-sm text-red-600">{newCardErrors.cardHolder}</p>
                        )}
                    </div>

                    <div className="mb-3">
                        <div className="flex gap-3">
                            {/* Expiry combined field */}
                            <div className="w-1/2">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    Expiry Date
                                </label>
                                <input
                                    name="expiry"
                                    value={newCard.expiry}
                                    onChange={handleNewCardChange}
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={5}
                                    placeholder="MM/YY"
                                    className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] ${
                                        (newCardErrors.expiryMonth || newCardErrors.expiryYear) ? "border-red-500" : "border-[#B2B2B2]"
                                    }`}
                                />
                                {(newCardErrors.expiryMonth || newCardErrors.expiryYear) && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {newCardErrors.expiryMonth || newCardErrors.expiryYear}
                                    </p>
                                )}
                            </div>

                            {/* CVV */}
                            <div className="w-1/2">
                                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                                    CVV
                                </label>
                                <input
                                    name="cvv"
                                    value={newCard.cvv}
                                    onChange={handleNewCardChange}
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    placeholder="123"
                                    className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] ${
                                        newCardErrors.cvv ? "border-red-500" : "border-[#B2B2B2]"
                                    }`}
                                />
                                {newCardErrors.cvv && (
                                    <p className="mt-1 text-sm text-red-600">{newCardErrors.cvv}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 mt-6">
                        <button
                            type="button"
                            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all cursor-pointer"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-[#6634B1] text-white hover:bg-[#EE34B1] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Processing..." : "Add Card"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    // Render modal using portal to avoid nested form issues
    if (typeof window !== 'undefined') {
        return createPortal(modalContent, document.body);
    }
    
    return null;
};

export const ChoseToPay = ({
    loadingCards, 
    cardsError, 
    cards, 
    handleInputChange, 
    formData,
    transactionType,
    transactionRef,
    onCardsRefresh
}: {
    loadingCards: boolean;
    cardsError: string;
    cards: any[];
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    formData: any;
    transactionType: number;
    transactionRef: string;
    onCardsRefresh?: (updatedCards: any[], selectedCardId?: string) => void;
}) => {
    const { data: session } = useSession();
    const token = (session as any)?.user?.token ?? (session as any)?.token ?? undefined;
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedCardCvv, setSelectedCardCvv] = useState<string>("");
    const [deletingCardId, setDeletingCardId] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    
    // Clear CVV when card selection changes
    useEffect(() => {
        setSelectedCardCvv("");
    }, [formData.cardId]);
    
    // Handle card deletion
    const handleDeleteCard = async (cardId: string) => {
        if (!token) {
            setDeleteError("Authentication required. Please log in again.");
            return;
        }
        
        setDeletingCardId(cardId);
        setDeleteError(null);
        
        try {
            const result = await deleteCard(token, { cardId });
            
            if (result.error) {
                setDeleteError(result.message || "Failed to delete card. Please try again.");
                setDeletingCardId(null);
                return;
            }
            
            // Success - refresh cards list
            try {
                const updatedCardsResponse = await fetchStaticCards(token);
                const updatedCards = updatedCardsResponse.cards || [];
                
                // If the deleted card was selected, clear the selection
                if (formData.cardId === cardId) {
                    const syntheticEvent = {
                        target: {
                            name: "cardId",
                            value: ""
                        }
                    } as React.ChangeEvent<HTMLInputElement>;
                    handleInputChange(syntheticEvent);
                    setSelectedCardCvv("");
                }
                
                // Pass updated cards to parent component
                if (onCardsRefresh) {
                    onCardsRefresh(updatedCards);
                }
            } catch (refreshError: any) {
                console.error("Failed to refresh cards after deletion:", refreshError);
                // Still show success even if refresh fails
                if (onCardsRefresh) {
                    onCardsRefresh([], undefined);
                }
            }
            
            setDeletingCardId(null);
        } catch (error: any) {
            setDeleteError(error?.message || "An error occurred while deleting the card.");
            setDeletingCardId(null);
        }
    };
    
    return (
        <div>
            <h3 className="2xl:text-[24px] lg:text-[20px] text-[16px] font-semibold text-[#000] mb-[10px]">
                Choose to pay
            </h3>
            {loadingCards && <p className="text-sm text-[#666] py-2">Loading cards…</p>}
            {/* {!loadingCards && cardsError && (
                <div className="text-sm text-red-600 py-2">{cardsError}</div>
            )} */}
            {deleteError && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{deleteError}</p>
                </div>
            )}
            {/* {!loadingCards && !cardsError && cards.length === 0 && (
                <div className="text-sm text-[#444] py-2">
                    No saved cards found.&nbsp;
                    <Link href="/wallet/add-card" className="underline">
                        Add a card
                    </Link>
                    &nbsp;to continue.
                </div>
            )} */}

            <div className="flex flex-col divide-y">
                {cards.map((c) => (
                    <div key={c.id} className="py-3">
                        <div className="flex items-center gap-3 lg:gap-4">
                            {/* Radio Button */}
                            <label htmlFor={`card-${c.id}`} className="cursor-pointer flex-shrink-0">
                                <input
                                    id={`card-${c.id}`}
                                    type="radio"
                                    name="cardId"
                                    value={c.id}
                                    onChange={(e) => {
                                        handleInputChange(e);
                                    }}
                                    checked={formData.cardId === c.id}
                                    className="2xl:w-[40px] lg:w-[30px] w-[25px] 2xl:h-[40px] lg:h-[30px] h-[25px] accent-black cursor-pointer"
                                />
                            </label>
                            
                            {/* Card Brand Logo */}
                            <div className="flex-shrink-0">
                                <BrandBadge brand={c.brand} className="2xl:w-10 2xl:h-10 lg:w-9 lg:h-9 w-8 h-8" />
                            </div>
                            
                            {/* Card Info */}
                            <div className="flex flex-col flex-1 min-w-0">
                                <span className="font-medium lg:text-[16px] text-[14px] text-[#000]">{c.brand || "Card"}</span>
                                <span className="text-[#666] lg:text-[14px] text-[12px]">•••• •••• •••• {c.last4}</span>
                                {c.nameOnCard && (
                                    <span className="text-xs text-[#666] mt-0.5">{c.nameOnCard}</span>
                                )}
                            </div>
                            
                            {/* CVV Input - Show only for selected card */}
                            {formData.cardId === c.id ? (
                                <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
                                    <span className="text-[#000] lg:text-[15px] text-[13px] font-medium whitespace-nowrap">Enter CVV:</span>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={4}
                                        placeholder="---"
                                        value={selectedCardCvv}
                                        required
                                        onChange={(e) => {
                                            const value = e.target.value.replace(/\D/g, "").slice(0, 4);
                                            setSelectedCardCvv(value);
                                            // Also update formData if needed
                                            if (handleInputChange) {
                                                const syntheticEvent = {
                                                    target: {
                                                        name: "cvv",
                                                        value: value
                                                    }
                                                } as React.ChangeEvent<HTMLInputElement>;
                                                handleInputChange(syntheticEvent);
                                            }
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        onFocus={(e) => e.stopPropagation()}
                                        className="w-[70px] lg:w-[80px] xl:w-[90px] lg:p-[10px] p-[8px] border border-[#B2B2B2] rounded-[8px] focus:outline-none focus:border-[#6634B1] lg:h-[42px] h-[38px] lg:text-[14px] text-[12px] text-center placeholder:text-[#999]"
                                    />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteCard(c.id);
                                        }}
                                        disabled={deletingCardId === c.id}
                                        className="text-red-500 hover:text-red-700 transition-colors lg:text-[18px] text-[16px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        title="Delete Card"
                                        aria-label="Delete Card"
                                    >
                                        {deletingCardId === c.id ? (
                                            <i className="fa-solid fa-spinner fa-spin"></i>
                                        ) : (
                                            <i className="fa-solid fa-trash"></i>
                                        )}
                                    </button>
                                    <i 
                                        className="fa-solid fa-circle-info text-[#6634B1] lg:text-[18px] text-[16px] cursor-help hover:text-[#EE34B1] transition-colors" 
                                        title="Enter the 3 or 4 digit CVV code on the back of your card"
                                    ></i>
                                </div>
                            ) : null}
                        </div>
                    </div>
                ))}
                
                {/* Add Card Button */}
                <div className="pt-3 border-t border-[#E9E9E9]">
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="w-full flex items-center gap-2 bg-[#fff] hover:bg-[#ede9e9] border border-[#B2B2B2] font-medium lg:text-[16px] text-[14px] px-[15px] py-[12px] rounded-[10px] transition-all duration-300 ease-in-out cursor-pointer"
                    >
                        <i className="fa-solid fa-plus"></i>
                        <span>Add New Card</span>
                    </button>
                </div>
            </div>

            {/* Add Card Modal */}
            <AddCardModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                cards={cards}
                transactionType={transactionType}
                transactionRef={transactionRef}
                onCardsRefresh={onCardsRefresh}
            />
        </div>
    )
}
