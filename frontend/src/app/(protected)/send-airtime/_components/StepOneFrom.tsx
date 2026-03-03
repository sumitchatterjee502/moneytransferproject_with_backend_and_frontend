"use client";

import CountryCodeSelector from "@/app/(auth)/_components/CountryCodeSelector";
import Link from "next/link";
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema, getAllowedCurrencies } from "../_schemas/stepOneFrom.schema";
import VoucherSelector from "../../shared/_components/Voucher";
import toast from "react-hot-toast";
import axiosInstance from "@/utils/axios";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import {
  setTransactionRef,
  setCreateTransactionDetails,
} from "@/lib/store/slices/airtime-bill-slice";
import Image from "next/image";
import {
  fetchExchangeRateDetails,
  fetchSingleTransactionConfig,
  type TransactionConfigItem,
} from "@/lib/api/transactionConfig";
import CryptoJS from "crypto-js"
import { AIRTIME_VOUCHER_OPTIONS as VOUCHER_OPTIONS, AIRTIME_VOUCHER_OPTIONS_TWO as VOUCHER_OPTIONS_TWO, MNO_OPTIONS } from "@/config/Voucher";

interface StepOneFromProps {
  currentStep: number;
  onNextStep: () => void;
}
type VoucherOption = {
  value: string;
  label: string;
  isSpecial?: boolean; // optional flag for "Own Amount"
};





type FormState = {
  mobileNumber: string;
  networkProvider: string;
  currency: string; // "USD" | "ZWG"
  voucher: string;
  customAmount?: string;
};

// Helper to parse priceList - handles both array and JSON string format
function parsePriceList(priceList: string[] | string | undefined): string[] {
  if (!priceList) return [];
  
  // If it's already an array, return it
  if (Array.isArray(priceList)) {
    return [...priceList];
  }
  
  // If it's a string, try to parse it as JSON
  if (typeof priceList === 'string') {
    try {
      const parsed = JSON.parse(priceList);
      if (Array.isArray(parsed)) {
        return parsed.map(item => String(item));
      }
    } catch (e) {
      // If parsing fails, treat as a single value or return empty
      console.warn('Failed to parse priceList as JSON:', e);
    }
  }
  
  return [];
}

const StepOneFrom: React.FC<StepOneFromProps> = ({
  currentStep,
  onNextStep,
}) => {
  const [countryCode, setCountrycode] = useState("+263");
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [limitsLoading, setLimitsLoading] = useState(false);
  const [apiMobileError, setApiMobileError] = useState<string | null>(null);
  const router = useRouter();
  const dispatch = useDispatch();
  const [voucherOptionsUsd, setVoucherOptionsUsd] =
    useState<VoucherOption[]>(VOUCHER_OPTIONS);
  const [voucherOptionsZwg, setVoucherOptionsZwg] =
    useState<VoucherOption[]>(VOUCHER_OPTIONS_TWO);
  // FX + config state
  // 1 USD = fxRateValue ZWG
  const [fxRateValue, setFxRateValue] = useState<number | null>(null);
  const [txnConfig, setTxnConfig] = useState<TransactionConfigItem | null>(
    null
  );

  // Limits that come from /transaction-config + /exchange-rate-details
  const [limitsState, setLimitsState] = useState<{
    minUSD: number | null;
    maxUSD: number | null;
    minZWG: number | null;
    maxZWG: number | null;
  }>({
    minUSD: null,
    maxUSD: null,
    minZWG: null,
    maxZWG: null,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    watch,
    clearErrors,
    setError,
  } = useForm<FormState>({
    resolver: yupResolver(schema) as any,
    mode: "onChange",
    defaultValues: {
      mobileNumber: "",
      networkProvider: "Econet",
      currency: "USD",
      voucher: "",
      customAmount: "",
    },
  });

  // Watches
  const selectedNetworkProvider = watch("networkProvider");
  const selectedCurrency = watch("currency");
  const selectedVoucher = watch("voucher");
  const customAmount = watch("customAmount");

  // ---------- Fetch FX + transaction-config ----------
  useEffect(() => {
    const loadLimits = async () => {
      const token = session?.user?.token;
      if (!token) return;

      try {
        setLimitsLoading(true);

        // 1) Get transaction config for AIRTIME
        const config = await fetchSingleTransactionConfig("AIRTIME", token);
        if (!config) return;

        // Store the config for voucher generation
        setTxnConfig(config);

        // Example: minimumValue: "10.000000", maximumValue: "500.000000" (USD)
        const minUSD = parseFloat(config.minimumValue || "0");
        const maxUSD = parseFloat(config.maximumValue || "0");

        let minZWG: number | null = null;
        let maxZWG: number | null = null;

        // 2) Get exchange rate USD -> ZWG
        try {
          const rateRes = await fetchExchangeRateDetails(
            {
              sourceCurrency: "USD",
              targetCurrency: "ZWG",
            },
            token
          );

          let rate: number | null = null;

          // Prefer data.currentRate
          if (rateRes?.data?.currentRate) {
            rate = Number(rateRes.data.currentRate);
            setFxRateValue(rate);
          } else if (
            Array.isArray(rateRes?.responseData) &&
            rateRes.responseData[0]?.rate
          ) {
            rate = Number(rateRes.responseData[0].rate);
            setFxRateValue(rate);
          } else {
            const rateValue =
              rateRes?.data?.currentRate ??
              Number(rateRes?.responseData?.[0]?.rate ?? NaN);
            if (Number.isFinite(rateValue)) {
              rate = rateValue;
              setFxRateValue(rate);
            } else {
              setFxRateValue(null);
              rate = null;
            }
          }

          // Example: 1 USD = 26.354 ZWG
          if (rate && Number.isFinite(rate)) {
            minZWG = minUSD; // 10 * 26.354 = 263.54
            maxZWG = maxUSD; // 500 * 26.354 = 13177
          }
        } catch (e) {
          console.error("exchange-rate-details error", e);
          setFxRateValue(null);
        }

        setLimitsState({
          minUSD: Number.isFinite(minUSD) ? minUSD : null,
          maxUSD: Number.isFinite(maxUSD) ? maxUSD : null,
          minZWG: Number.isFinite(minZWG as number) ? (minZWG as number) : null,
          maxZWG: Number.isFinite(maxZWG as number) ? (maxZWG as number) : null,
        });
      } catch (e) {
        console.error("transaction-config error", e);
        setTxnConfig(null);
      } finally {
        setLimitsLoading(false);
      }
    };

    loadLimits();
  }, [session?.user?.token]);

  useEffect(() => {
    if (!txnConfig) {
      // Fallback to hardcoded lists
      setVoucherOptionsUsd(VOUCHER_OPTIONS);
      setVoucherOptionsZwg(VOUCHER_OPTIONS_TWO);
      return;
    }

    const minUsd = parseFloat(txnConfig.minimumValue || "0");
    if (!Number.isFinite(minUsd) || minUsd <= 0) {
      setVoucherOptionsUsd(VOUCHER_OPTIONS);
      setVoucherOptionsZwg(VOUCHER_OPTIONS_TWO);
      return;
    }

    // 👉 Offsets in USD: min, min+5, min+10, ...
    let offsets = [];
    let offsetsZwg = [];
    const parsedPriceList = parsePriceList(txnConfig?.priceList);
    if (parsedPriceList && parsedPriceList.length > 0) {
      offsets = parsedPriceList.map((item) => Number(item));
      console.log("offsets from priceList", offsets);
    } else {
      offsets = [0, 5, 10, 15, 20, 25];
    }
    
    // ---------- USD vouchers ----------
    const usdDynamic: VoucherOption[] = offsets.map((offset) => {
      const amount =  offset;
      const value = amount.toFixed(2); // e.g. "105.00"
      return {
        value,
        label: `$${value}`,
      };
    });
    usdDynamic.push({ value: "own", label: "Own Amount", isSpecial: true });
    setVoucherOptionsUsd(usdDynamic);

    const parsedPriceListZwg = parsePriceList(txnConfig?.priceListZwg);
    if (parsedPriceListZwg && parsedPriceListZwg.length > 0) {
      offsetsZwg = parsedPriceListZwg.map((item) => Number(item));
      console.log("offsets ZWG from priceListZwg", offsetsZwg);
    } else {
      offsetsZwg = [0, 5, 10, 15, 20, 25];
    }
    // ---------- ZWG vouchers (using minZwg) ----------
    if (fxRateValue && fxRateValue > 0) {
      // minZwg = minUsd * fxRateValue
      const zwgDynamic: VoucherOption[] = offsetsZwg.map((offset) => {
        const baseUsd = offset;
        //const zwgAmount = baseUsd * fxRateValue;
        const zwgAmount = baseUsd ;

        // Usually ZWG will be integer-ish, so round
        const rounded = Math.round(zwgAmount);

        return {
          value: rounded.toString(),         // payload value
          label: `ZWG ${rounded}`,           // label shown to user
        };
      });

      zwgDynamic.push({ value: "own", label: "Own Amount", isSpecial: true });
      setVoucherOptionsZwg(zwgDynamic);
    } else {
      // if rate not available, fallback
      setVoucherOptionsZwg(VOUCHER_OPTIONS_TWO);
    }
  }, [txnConfig, fxRateValue]);


  // Update currency when network provider changes
  useEffect(() => {
    const allowedCurrencies = getAllowedCurrencies(selectedNetworkProvider);
    if (!allowedCurrencies.includes(selectedCurrency)) {
      setValue("currency", allowedCurrencies[0]);
    }
  }, [selectedNetworkProvider, selectedCurrency, setValue]);

  // Clear custom amount when switching away from "own" voucher
  useEffect(() => {
    if (selectedVoucher !== "own") {
      setValue("customAmount", "");
      clearErrors("customAmount");
    }
  }, [selectedVoucher, setValue, clearErrors]);

  // ---------- LIVE VALIDATION for customAmount (USD / ZWG with USD config) ----------
  useEffect(() => {
    // Only validate when Own Amount is selected
    if (selectedVoucher !== "own") {
      clearErrors("customAmount");
      return;
    }

    if (!txnConfig) {
      clearErrors("customAmount");
      return;
    }

    const raw = String(customAmount ?? "").trim();

    if (!raw) {
      clearErrors("customAmount");
      return;
    }

    const amt = Number(raw);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("customAmount", {
        type: "manual",
        message: "Enter a valid amount.",
      });
      return;
    }

    const minUsd = parseFloat(txnConfig.minimumValue || "0"); // 100
    const maxUsd = parseFloat(txnConfig.maximumValue || "0"); // 10000
    const stepUsd = parseFloat(txnConfig.minimumDenomination || "0"); // 0.01

    const round2 = (n: number) => Math.round(n * 100) / 100;

    // Decide which USD value to validate
    let valUsd: number;

    if (selectedCurrency === "USD") {
      valUsd = round2(amt);
    } else if (selectedCurrency === "ZWG") {
      if (!fxRateValue || fxRateValue <= 0) {
        clearErrors("customAmount");
        return;
      }
      // 1 USD = fxRateValue ZWG  →  USD = ZWG / fxRateValue
      valUsd = round2(amt / fxRateValue);
    } else {
      // other currency: don't apply this config
      clearErrors("customAmount");
      return;
    }

    const minZwg =
      fxRateValue && fxRateValue > 0 ? minUsd * fxRateValue : NaN;
    const maxZwg =
      fxRateValue && fxRateValue > 0 ? maxUsd * fxRateValue : NaN;
    const stepZwg =
      fxRateValue && fxRateValue > 0 ? stepUsd * fxRateValue : NaN;

    const isUsd = selectedCurrency === "USD";

    // MIN
    if (!Number.isFinite(valUsd) || valUsd < minUsd) {
      const msg = isUsd
        ? `Minimum amount is ${minUsd.toFixed(2)} ${txnConfig.currency}.`
        : Number.isFinite(minZwg)
          ? `Minimum amount is ${minZwg.toFixed(
            2
          )} ZWG (equivalent to ${minUsd.toFixed(
            2
          )} ${txnConfig.currency}).`
          : `Minimum amount is equivalent to ${minUsd.toFixed(
            2
          )} ${txnConfig.currency}.`;
      setError("customAmount", { type: "manual", message: msg });
      return;
    }

    // MAX
    if (valUsd > maxUsd) {
      const msg = isUsd
        ? `Maximum amount is ${maxUsd.toFixed(2)} ${txnConfig.currency}.`
        : Number.isFinite(maxZwg)
          ? `Maximum amount is ${maxZwg.toFixed(
            2
          )} ZWG (equivalent to ${maxUsd.toFixed(
            2
          )} ${txnConfig.currency}).`
          : `Maximum amount is equivalent to ${maxUsd.toFixed(
            2
          )} ${txnConfig.currency}.`;
      setError("customAmount", { type: "manual", message: msg });
      return;
    }

    // STEP: use cents for USD
    if (stepUsd > 0) {
      const factor = 100;
      const scaledUsd = Math.round(valUsd * factor);
      const scaledStepUsd = Math.round(stepUsd * factor);

      if (scaledUsd % scaledStepUsd !== 0) {
        const msg = isUsd
          ? `Amount must be in steps of ${stepUsd.toFixed(
            2
          )} ${txnConfig.currency}.`
          : Number.isFinite(stepZwg)
            ? `Amount must be in steps of ${stepZwg.toFixed(
              2
            )} ZWG (equivalent to ${stepUsd.toFixed(
              2
            )} ${txnConfig.currency}).`
            : `Amount must be in steps equivalent to ${stepUsd.toFixed(
              2
            )} ${txnConfig.currency}.`;
        setError("customAmount", { type: "manual", message: msg });
        return;
      }
    }

    // Passed all checks
    clearErrors("customAmount");
  }, [
    customAmount,
    selectedVoucher,
    selectedCurrency,
    txnConfig,
    fxRateValue,
    clearErrors,
    setError,
  ]);

  // ---------- Submit ----------
  const onSubmit = async (data: FormState) => {
    if (!session?.user?.profile_complete_status) {
      toast.error("Please update your profile to continue");
      return;
    }

    // Extra guard on submit using same config logic
    if (data.voucher === "own" && txnConfig) {
      const raw = String(data.customAmount ?? "").trim();
      if (!raw) {
        setError("customAmount", {
          type: "manual",
          message: "Please enter an amount.",
        });
        return;
      }

      const amt = Number(raw);
      if (!Number.isFinite(amt) || amt <= 0) {
        setError("customAmount", {
          type: "manual",
          message: "Enter a valid amount.",
        });
        return;
      }

      const minUsd = parseFloat(txnConfig.minimumValue || "0");
      const maxUsd = parseFloat(txnConfig.maximumValue || "0");
      const stepUsd = parseFloat(txnConfig.minimumDenomination || "0");

      const round2 = (n: number) => Math.round(n * 100) / 100;

      let valUsd: number;
      if (data.currency === "USD") {
        valUsd = round2(amt);
      } else if (data.currency === "ZWG") {
        if (!fxRateValue || fxRateValue <= 0) {
          setError("customAmount", {
            type: "manual",
            message: "Unable to validate amount, rate not available.",
          });
          return;
        }
        valUsd = round2(amt / fxRateValue);
      } else {
        valUsd = NaN;
      }

      const minZwg =
        fxRateValue && fxRateValue > 0 ? minUsd * fxRateValue : NaN;
      const maxZwg =
        fxRateValue && fxRateValue > 0 ? maxUsd * fxRateValue : NaN;
      const stepZwg =
        fxRateValue && fxRateValue > 0 ? stepUsd * fxRateValue : NaN;

      const isUsd = data.currency === "USD";

      // MIN
      if (!Number.isFinite(valUsd) || valUsd < minUsd) {
        const msg = isUsd
          ? `Minimum amount is ${minUsd.toFixed(2)} ${txnConfig.currency}.`
          : Number.isFinite(minZwg)
            ? `Minimum amount is ${minZwg.toFixed(
              2
            )} ZWG (equivalent to ${minUsd.toFixed(
              2
            )} ${txnConfig.currency}).`
            : `Minimum amount is equivalent to ${minUsd.toFixed(
              2
            )} ${txnConfig.currency}.`;
        setError("customAmount", { type: "manual", message: msg });
        return;
      }

      // MAX
      if (valUsd > maxUsd) {
        const msg = isUsd
          ? `Maximum amount is ${maxUsd.toFixed(2)} ${txnConfig.currency}.`
          : Number.isFinite(maxZwg)
            ? `Maximum amount is ${maxZwg.toFixed(
              2
            )} ZWG (equivalent to ${maxUsd.toFixed(
              2
            )} ${txnConfig.currency}).`
            : `Maximum amount is equivalent to ${maxUsd.toFixed(
              2
            )} ${txnConfig.currency}.`;
        setError("customAmount", { type: "manual", message: msg });
        return;
      }

      // STEP
      if (stepUsd > 0) {
        const factor = 100;
        const scaledUsd = Math.round(valUsd * factor);
        const scaledStepUsd = Math.round(stepUsd * factor);

        if (scaledUsd % scaledStepUsd !== 0) {
          const msg = isUsd
            ? `Amount must be in steps of ${stepUsd.toFixed(
              2
            )} ${txnConfig.currency}.`
            : Number.isFinite(stepZwg)
              ? `Amount must be in steps of ${stepZwg.toFixed(
                2
              )} ZWG (equivalent to ${stepUsd.toFixed(
                2
              )} ${txnConfig.currency}).`
              : `Amount must be in steps equivalent to ${stepUsd.toFixed(
                2
              )} ${txnConfig.currency}.`;
          setError("customAmount", { type: "manual", message: msg });
          return;
        }
      }
    }

    // 👉 Only reaches here if validation is OK
    setLoading(true);

    try {
      const token = session?.user?.token;
      const userId = session?.user?.userId;
      const payload = {
        userId: userId,
        mno: data?.networkProvider ?? "",
        currency: data?.currency ?? "",
        mobile: data?.mobileNumber ?? "",
        countryCode: countryCode,
        amount: data?.voucher === "own" ? data?.customAmount : data?.voucher,
      };

      console.log("payload", payload);

      const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
      const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;

      const response = await axiosInstance.post(
        "/users/create-airtime-transactions",
        encryptedPayload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'text/plain',
          },
        }
      );

      const resData = response.data;

      if (resData?.responseData?.length) {
        dispatch(setCreateTransactionDetails(resData.responseData[0]));
      }

      if (resData?.error) {
        setLoading(false);
        toast.error(
          resData?.message || "Failed to create airtime transaction."
        );
      } else {
        const transactionRef = resData?.responseData?.length
          ? resData.responseData[0]?.transactionRef
          : "";
        if (!transactionRef) {
          toast.error(
            resData?.message || "Failed to create airtime transaction."
          );
        }
        toast.success(
          resData?.message || "Airtime transaction created successfully."
        );
        dispatch(setTransactionRef(transactionRef));
        onNextStep();
      }
    } catch (error: any) {
      setLoading(false);
      if (error?.response?.status === 401) {
        router.push("/signin");
      } else {
        const errorMessage = 
          error?.response?.data?.message ||
          error?.message ||
          "Something went wrong.";
        
        // Check if error is related to mobile number
        const mobileError = 
          error?.response?.data?.errors?.mobileNumber ||
          error?.response?.data?.errors?.mobile ||
          (errorMessage?.toLowerCase().includes("mobile") || 
           errorMessage?.toLowerCase().includes("phone") ||
           errorMessage?.toLowerCase().includes("number"))
            ? errorMessage
            : null;
        
        if (mobileError) {
          setApiMobileError(mobileError);
        }
        
        toast.error(errorMessage);
      }
    }
  };

  const getAmountLimits = () => {
    if (selectedCurrency === "USD") {
      return {
        min: limitsState.minUSD ?? 10, // fallback to 10 if API not loaded
        max: limitsState.maxUSD ?? 500,
        symbol: "$",
      };
    } else {
      return {
        min: limitsState.minZWG ?? 263.54, // fallback
        max: limitsState.maxZWG ?? 13177, // fallback
        symbol: "ZWG ",
      };
    }
  };

  const limits = getAmountLimits();

  const watchedCurrency = watch("currency");
  const allowedCurrencies = getAllowedCurrencies(selectedNetworkProvider);
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Form One */}
        <div
          id="formStep1"
          className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5 2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]"
          style={{ display: currentStep === 1 ? "flex" : "none" }}
        >
          <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
            <Link
              href="/dashboard"
              className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer"
            >
              <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]" />
            </Link>
            <h2 className="text-center text-[18px] text-[#000] font-semibold">
              Send Airtime
            </h2>
          </div>

          {/* Left Section */}
          <div className="xl:w-1/2 lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
            <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] md:mb-[20px] mb-[15px]">
              Recipient details
            </h2>

            {/* Network Provider Selection */}
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Select MNO
              </label>

              <div className="flex flex-wrap gap-4">
                {MNO_OPTIONS.map((opt) => {
                  const selected = watch("networkProvider") === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-3 cursor-pointer border rounded-[10px] px-4 py-3 lg:text-[18px] md:text-[16px] text-[15px] transition-all duration-200 ${selected
                        ? "border-[#6634B1] bg-[#f8f3ff]"
                        : "border-[#B2B2B2] bg-white"
                        }`}
                      aria-label={`Select ${opt.label}`}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        {...register("networkProvider")}
                        className="accent-[#6634B1] h-[18px] w-[18px]"
                      />
                      <Image
                        src={opt.img}
                        alt={`${opt.label} logo`}
                        width={40}
                        height={40}
                        className="object-contain rounded"
                        priority={false}
                      />
                      <span className="whitespace-nowrap">{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {errors.networkProvider && (
                <p className="text-red-500 text-sm mt-2">
                  {errors.networkProvider.message as string}
                </p>
              )}
            </div>

            {/* Mobile Number */}
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Mobile number
              </label>
              <div className="flex gap-2">
                <div className="relative w-[150px]">
                  <CountryCodeSelector
                    onSelectionChange={(selection: string) => {
                      setCountrycode(selection);
                    }}
                    defaultValue="ZIM"
                    isDisable={true}
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Enter Recipients mobile number"
                    maxLength={10}
                    {...register("mobileNumber", {
                      onChange: () => {
                        setApiMobileError(null);
                      },
                    })}
                    className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${errors.mobileNumber || apiMobileError
                      ? "border-red-500"
                      : "border-[#B2B2B2]"
                      }`}
                  />
                  {(errors.mobileNumber || apiMobileError) && (
                    <p className="text-red-500 text-sm mt-1">
                      {(errors.mobileNumber?.message as string) || apiMobileError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Section */}
          <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
            {/* <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] md:mb-[20px] mb-[15px]">
              Select Value
            </h2> */}
            <div className="flex lg:flex-row flex-col lg:items-center justify-between mb-[30px]">
              <h2 className="text-[16px] font-semibold text-[#000] mb-[15px] lg:mb-0">
                Select Value ({watchedCurrency})
              </h2>

              <select
                  {...register("currency")}
                  className={`w-full lg:max-w-[150px] p-[10px] bg-[#E9E9E9] text-[#535353] rounded-[10px]
                    }`}
                >
                  {allowedCurrencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
                {errors.currency && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.currency.message as string}
                  </p>
                )}
            </div>
            
            {/* Voucher Amount Limits Info */}
          <div className="mb-4 p-2 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              {limitsLoading
                ? "Loading amount limits..."
                : `Amount range: ${limits.symbol}${limits.min.toFixed(
                    2
                  )} - ${limits.symbol}${limits.max.toFixed(2)}`}
            </p>
          </div>

            {/* Currency Selection */}
            
            {selectedCurrency === "USD" ? (
              <VoucherSelector options={voucherOptionsUsd} register={register} />
            ) : (
              <VoucherSelector options={voucherOptionsZwg} register={register} />
            )}



            {/* Custom Amount Input - Show when "Own Amount" is selected */}
            {selectedVoucher === "own" && (
              <div className="mt-[20px]">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Enter Amount ({selectedCurrency})
                </label>
                <div className="mb-2">
                  <p className="text-sm text-gray-600">
                    {selectedCurrency === "USD"
                      ? "Enter your custom amount in USD."
                      : "Enter your custom amount in ZWG."}
                  </p>
                </div>
                <input
                  type="number"
                  placeholder={`Enter amount (${selectedCurrency})`}
                  {...register("customAmount")}
                  className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${errors.customAmount
                    ? "border-red-500"
                    : "border-[#B2B2B2]"
                    }`}
                />
                {errors.customAmount && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.customAmount.message as string}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Submit Button - Only show when on step 1 */}
        {currentStep === 1 && (
          <div className="send-airtime-btn 2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
            <button
              type="submit"
              disabled={hasErrors || loading || !isValid}
              className={`w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out ${!hasErrors && isValid && !loading
                ? "bg-[#6634B1] hover:bg-[#EE34B1] cursor-pointer"
                : "bg-gray-400 cursor-not-allowed"
                }`}
              id="nextBtn"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin h-5 w-5 mr-2 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  Verify...
                </span>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        )}
      </form>
    </>
  );
};

export default StepOneFrom;
