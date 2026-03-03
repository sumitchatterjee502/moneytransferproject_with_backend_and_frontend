// src/app/(protected)/electricity-bill/_components/StepOneFrom.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useForm, SubmitHandler, Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import CountryCodeSelector from "@/app/(auth)/_components/CountryCodeSelector";
import {
  stepOneFormSchema,
  type StepOneFormValues,
} from "../_schemas/stepOneFrom.schema";
import { useSession } from "next-auth/react";
import {
  validateElectricity as validateElectricityApi,
  createAirtimeTransaction,
} from "@/lib/api/electricityApi";
import toast from "react-hot-toast";
import { store } from "@/lib/store/store";
import { startLoading, stopLoading } from "@/lib/store/slices/ui-slice";
import {
  setStepOneForm,
  setTransactionDetails as setElcTransactionDetails,
} from "@/lib/store/slices/electricity-bill-slice";
import { useAppDispatch } from "@/lib/store/hooks";
import { setTransactionRef } from "@/lib/store/slices/airtime-bill-slice";
import VoucherSelector from "../../shared/_components/Voucher";
import { useRouter } from "next/navigation";
import {
  fetchSingleTransactionConfig,
  fetchExchangeRateDetails,
} from "@/lib/api/transactionConfig";
import CryptoJS from "crypto-js"
import { ELECTRICITY_VOUCHER_OPTIONS as VOUCHER_OPTIONS, ELECTRICITY_VOUCHER_OPTIONS_TWO as VOUCHER_OPTIONS_TWO } from "@/config/Voucher";
import { TransactionConfigItem } from "@/lib/api/transactionConfig";

type VoucherOption = {
  value: string;
  label: string;
  isSpecial?: boolean; // optional flag for "Own Amount"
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

interface StepOneFromProps {
  currentStep: number;
  onNextStep: (data: StepOneFormValues) => void;
}

const StepOneFrom: React.FC<StepOneFromProps> = ({
  currentStep,
  onNextStep,
}) => {
  const [selectedVoucher, setSelectedVoucher] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [isValidated, setIsValidated] = useState(false);
  const [meterOwnerName, setMeterOwnerName] = useState("");
  const [availableCurrencies, setAvailableCurrencies] = useState<string[]>([
    "USD",
    "ZIG",
  ]);

  // Limits that come from /transaction-config + /exchange-rate-details
  const [limitsState, setLimitsState] = useState<{
    minUSD: number | null;
    maxUSD: number | null;
    minZIG: number | null;
    maxZIG: number | null;
  }>({
    minUSD: null,
    maxUSD: null,
    minZIG: null,
    maxZIG: null,
  });

  const [limitsLoading, setLimitsLoading] = useState(false);
  const [txnConfig, setTxnConfig] = useState<TransactionConfigItem | null>(null);
  const [voucherOptionsUsd, setVoucherOptionsUsd] = useState<VoucherOption[]>(VOUCHER_OPTIONS);
  const [voucherOptionsZwg, setVoucherOptionsZwg] = useState<VoucherOption[]>(VOUCHER_OPTIONS_TWO);

  const defaultValues: StepOneFormValues = {
    mobileNumber: "",
    networkProvider: undefined,
    currency: "USD",
    voucher: "",
    customAmount: undefined,
    recipientName: "",
    recipientAddress: "",
    meterNumber: "",
  };

  const [countryCode, setCountrycode] = useState("UK");
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    getValues,
    setError,
    clearErrors,
  } = useForm<StepOneFormValues>({
    resolver: yupResolver(stepOneFormSchema) as Resolver<StepOneFormValues>,
    mode: "onChange",
    defaultValues,
    shouldUnregister: true,
  });

  const { data: session } = useSession();
  const dispatch = useAppDispatch();

  const watchedCurrency = watch("currency");
  const watchedVoucher = watch("voucher");
  const selectedVoucherData = watchedVoucher;
  const watchedMeterNumber = watch("meterNumber");
  const watchedCustomAmount = watch("customAmount");

  /* -------------------------------------------------- */
  /*   FETCH LIMITS FROM APIs                           */
  /* -------------------------------------------------- */
  useEffect(() => {
    const loadLimits = async () => {
      const token = session?.user?.token as string | undefined;
      if (!token) return;

      try {
        setLimitsLoading(true);

        // 1) Get transaction config for ELECTRICITY
        const config = await fetchSingleTransactionConfig("ELECTRICITY", token);
        if (!config) return;

        // Store the config for voucher generation
        setTxnConfig(config);

        // Example: minimumValue: "10.000000", maximumValue: "500.000000" (USD)
        const minUSD = parseFloat(config.minimumValue || "0");
        const maxUSD = parseFloat(config.maximumValue || "0");

        let minZIG: number | null = null;
        let maxZIG: number | null = null;

        // 2) Get exchange rate USD -> ZWG
        try {
          const rateRes = await fetchExchangeRateDetails(
            {
              sourceCurrency: "USD",
              targetCurrency: "ZWG", // as per your response
            },
            token
          );

          let rate: number | undefined;

          // Prefer data.currentRate
          if (rateRes?.data?.currentRate) {
            rate = Number(rateRes.data.currentRate);
          } else if (
            Array.isArray(rateRes?.responseData) &&
            rateRes.responseData[0]?.rate
          ) {
            rate = Number(rateRes.responseData[0].rate);
          }

          // Example: 1 USD = 26.354 ZWG
          if (rate && Number.isFinite(rate)) {
            minZIG = minUSD * rate; // 10 * 26.354 = 263.54
            maxZIG = maxUSD * rate; // 500 * 26.354 = 13177
          }
        } catch (e) {
          console.error("exchange-rate-details error", e);
        }

        setLimitsState({
          minUSD: Number.isFinite(minUSD) ? minUSD : null,
          maxUSD: Number.isFinite(maxUSD) ? maxUSD : null,
          minZIG: Number.isFinite(minZIG as number) ? (minZIG as number) : null,
          maxZIG: Number.isFinite(maxZIG as number) ? (maxZIG as number) : null,
        });
      } catch (e) {
        console.error("transaction-config error", e);
      } finally {
        setLimitsLoading(false);
      }
    };

    loadLimits();
  }, [session?.user?.token]);

  /* -------------------------------------------------- */
  /*   GENERATE DYNAMIC VOUCHERS FROM PRICELIST         */
  /* -------------------------------------------------- */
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

    // Get FX rate for ZWG conversion
    const fxRate = limitsState.minZIG && limitsState.minUSD 
      ? limitsState.minZIG / limitsState.minUSD 
      : null;

    // 👉 Offsets in USD from priceList
    let offsetsUsd = [];
    const parsedPriceList = parsePriceList(txnConfig?.priceList);
    if (parsedPriceList && parsedPriceList.length > 0) {
      offsetsUsd = parsedPriceList.map((item) => Number(item));
      console.log("offsets USD from priceList", offsetsUsd);
    } else {
      offsetsUsd = [0, 5, 10, 15, 20, 25];
    }

    // 👉 Offsets in ZWG from priceListZwg (if available)
    let offsetsZwg = [];
    const parsedPriceListZwg = parsePriceList((txnConfig as any)?.priceListZwg || (txnConfig as any)?.pricelistZwg);
    if (parsedPriceListZwg && parsedPriceListZwg.length > 0) {
      offsetsZwg = parsedPriceListZwg.map((item) => Number(item));
      console.log("offsets ZWG from priceListZwg", offsetsZwg);
    } else if (fxRate && fxRate > 0) {
      // Fallback: convert USD offsets to ZWG
      offsetsZwg = offsetsUsd.map(offset => Math.round(offset * fxRate));
    } else {
      offsetsZwg = [0, 5, 10, 15, 20, 25];
    }

    // ---------- USD vouchers ----------
    const usdDynamic: VoucherOption[] = offsetsUsd.map((offset) => {
      const amount = offset;
      const value = amount.toFixed(2); // e.g. "105.00"
      return {
        value,
        label: `$${value}`,
      };
    });
    usdDynamic.push({ value: "own", label: "Own Amount", isSpecial: true });
    setVoucherOptionsUsd(usdDynamic);

    // ---------- ZWG vouchers ----------
    const zwgDynamic: VoucherOption[] = offsetsZwg.map((offset) => {
      const rounded = Math.round(offset);
      return {
        value: rounded.toString(),         // payload value
        label: `ZIG ${rounded}`,           // label shown to user
      };
    });
    zwgDynamic.push({ value: "own", label: "Own Amount", isSpecial: true });
    setVoucherOptionsZwg(zwgDynamic);
  }, [txnConfig, limitsState.minZIG, limitsState.minUSD]);

  const toAmountString = (val?: string) => {
    const n = Number(val);
    return Number.isFinite(n) ? n.toFixed(2) : "";
  };

  const getAmountLimits = () => {
    if (watchedCurrency === "USD") {
      return {
        min: limitsState.minUSD ?? 10, // fallback to 10 if API not loaded
        max: limitsState.maxUSD ?? 500,
        symbol: "$",
      };
    } else {
      return {
        min: limitsState.minZIG ?? 10, // fallback: 10 * 26.354
        max: limitsState.maxZIG ?? 500, // fallback: 500 * 26.354
        symbol: "ZIG ",
      };
    }
  };

  const limits = getAmountLimits();

  /* -------------------------------------------------- */
  /*   HANDLE VOUCHER CHANGE BASED ON RHF VALUE         */
  /* -------------------------------------------------- */
  const handleVoucherChange = (value: string) => {
    setSelectedVoucher(value);
    setValue("voucher", value);
    if (value !== "own") {
      setValue("customAmount", undefined);
      clearErrors("customAmount");
    }
  };

  // Whenever voucher value (from RHF) changes, sync local state + customAmount
  useEffect(() => {
    if (!watchedVoucher) return;
    handleVoucherChange(watchedVoucher);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedVoucher]);

  /* -------------------------------------------------- */
  /*   LIVE VALIDATION FOR OWN AMOUNT                   */
  /* -------------------------------------------------- */
  useEffect(() => {
    if (selectedVoucherData !== "own") {
      clearErrors("customAmount");
      return;
    }

    const rawVal = (watchedCustomAmount || "").trim();
    const { min, max, symbol } = getAmountLimits();

    if (!rawVal) {
      setError("customAmount", {
        type: "manual",
        message: "Custom amount is required",
      });
      return;
    }

    const numeric = Number(rawVal);

    if (!Number.isFinite(numeric)) {
      setError("customAmount", {
        type: "manual",
        message: "Please enter a valid numeric amount.",
      });
      return;
    }

    if (numeric < min || numeric > max) {
      setError("customAmount", {
        type: "manual",
        message: `Amount must be between ${symbol}${min.toFixed(
          2
        )} and ${symbol}${max.toFixed(2)}.`,
      });
      return;
    }

    // ✅ valid
    clearErrors("customAmount");
  }, [
    selectedVoucherData,
    watchedCustomAmount,
    watchedCurrency,
    limitsState.minUSD,
    limitsState.maxUSD,
    limitsState.minZIG,
    limitsState.maxZIG,
    setError,
    clearErrors,
  ]);

  const validateMeter = async () => {
    const input = String(watch("meterNumber") ?? "").trim();
    if (!input) return;

    setIsValidating(true);
    setValidationError("");
    setIsValidated(false);
    setMeterOwnerName("");
    store.dispatch(startLoading());

    try {
      const token = session?.user?.token as string | undefined;
      const userId = session?.user?.userId as string | undefined;

      if (!token || !userId) {
        router.push("/signin");
        setValidationError("Missing session token or userId.");
        return;
      }

      const payload = {
        userId,
        meterNumber: Number(input),
      };

      const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
      const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;

      const res = await validateElectricityApi(token, encryptedPayload);

      if (res?.error) {
        store.dispatch(stopLoading());
        setValidationError(res?.message || "Validation failed");
        return;
      }

      const rawName = res?.responseData?.[0]?.AccountName ?? "";
      const rawAddress = res?.responseData?.[0]?.Address ?? "";
      const accountName = rawName.replace(/\s+/g, " ").trim();
      const accountAddress = rawAddress.replace(/\s+/g, " ").trim();

      if (!accountName) {
        store.dispatch(stopLoading());
        setValidationError("No account name found for this meter.");
        return;
      }

      setMeterOwnerName(accountName);
      setIsValidated(true);
      setValue("recipientName", accountName);
      setValue("recipientAddress", accountAddress);
      setAvailableCurrencies(["USD", "ZIG"]);
    } catch (err: any) {
      store.dispatch(stopLoading());
      setValidationError(
        err?.response?.data?.message || err?.message || "Validation failed"
      );
    } finally {
      store.dispatch(stopLoading());
      setIsValidating(false);
    }
  };

  const onSubmit: SubmitHandler<StepOneFormValues> = async (data) => {
    if (!session?.user?.profile_complete_status) {
      toast.error("Please update your profile to continue");
      return;
    }

    store.dispatch(startLoading());
    try {
      const token = session?.user?.token as string | undefined;
      const userId = session?.user?.userId as string | undefined;

      if (!token || !userId) {
        store.dispatch(stopLoading());
        const msg = "Missing session token or userId. Please sign in again.";
        setValidationError(msg);
        toast?.error?.(msg);
        return;
      }

      // extra safety; live validation should already handle it
      if (data.voucher === "own") {
        const { min, max, symbol } = getAmountLimits();
        const rawVal = data.customAmount as any;
        const numeric = Number(rawVal);

        if (!Number.isFinite(numeric)) {
          const msg = "Please enter a valid numeric amount.";
          setError("customAmount", { type: "manual", message: msg });
          toast.error(msg);
          store.dispatch(stopLoading());
          return;
        }

        if (numeric < min || numeric > max) {
          const msg = `Amount must be between ${symbol}${min.toFixed(
            2
          )} and ${symbol}${max.toFixed(2)}.`;
          setError("customAmount", { type: "manual", message: msg });
          toast.error(msg);
          store.dispatch(stopLoading());
          return;
        }
      }

      const amount =
        data.voucher === "own"
          ? toAmountString(data.customAmount as any)
          : toAmountString(data.voucher as any);

      if (!amount) {
        store.dispatch(stopLoading());
        const msg = "Please select or enter a valid amount.";
        setValidationError(msg);
        toast?.error?.(msg);
        return;
      }

      const payload = {
        userId,
        mno: "ZETDC",
        currency: data.currency,
        mobile: data.mobileNumber,
        countryCode,
        amount,
        meterNumber: Number(getValues("meterNumber")),
      };

      const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
      const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;

      const res = await createAirtimeTransaction(token, encryptedPayload);

      if (res?.error) {
        store.dispatch(stopLoading());
        const msg = res?.message || "Failed to create transaction.";
        setValidationError(msg);
        toast?.error?.(msg);
        return;
      }

      const rd = res?.responseData as any;
      const transactionRef: string | undefined = Array.isArray(rd)
        ? rd?.[0]?.transactionRef
        : rd?.transactionRef;

      if (!transactionRef) {
        store.dispatch(stopLoading());
        const msg = "Transaction reference missing.";
        setValidationError(msg);
        toast?.error?.(msg);
        return;
      }

      dispatch(setTransactionRef(transactionRef));
      dispatch(setStepOneForm(data));
      if (Array.isArray(rd)) {
        localStorage.setItem("setStepOneForm", rd[0]?.totalValueInGBP ?? "");
        dispatch(setElcTransactionDetails(rd[0]));
      } else {
        dispatch(setElcTransactionDetails(rd ?? res));
      }

      toast?.success?.(res?.message || "Transaction initiated.");
      onNextStep(data);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err?.message || "Something went wrong.";
      setValidationError(msg);
      toast?.error?.(msg);
    } finally {
      store.dispatch(stopLoading());
    }
  };

  return (
    <form id="formStep1" onSubmit={handleSubmit(onSubmit)}>
      <div
        className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5 2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]"
        style={{ display: currentStep === 1 ? "flex" : "none" }}
      >
        {/* Left Side */}
        <div className="xl:w-1/2 bg-white xl:border-r border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] px-[10px] py-[10px] rounded-[10px]">
          <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] font-semibold text-[#000] lg:block hidden mb-[30px]">
            Recipient details
          </h2>

          {/* Meter Number */}
          <div className="mb-3">
            <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
              Meter number
            </label>
            <div className="flex gap-2">
              <input
                {...register("meterNumber")}
                type="text"
                placeholder="Enter meter number here"
                className="w-full p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none text-[15px]"
              />
              <button
                type="button"
                onClick={validateMeter}
                disabled={isValidating || isValidated || !watchedMeterNumber}
                className="bg-[#6634B1] text-white hover:bg-[#ee34b1] px-[20px] py-[10px] rounded-[10px] transition-all disabled:bg-gray-400 disabled:cursor-not-allowed min-w-[120px] cursor-pointer"
              >
                {isValidating
                  ? "Checking..."
                  : isValidated
                  ? "✓ Validated"
                  : "Validate"}
              </button>
            </div>
            {errors.meterNumber && (
              <p className="text-red-500 text-sm mt-1">
                {errors.meterNumber.message}
              </p>
            )}
            {validationError && (
              <p className="text-red-500 text-sm mt-1">{validationError}</p>
            )}
          </div>

          {/* Recipient Details (after meter validation) */}
          {isValidated && (
            <>
              <div className="mb-3">
                <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
                  Recipient's Name
                </label>
                <input
                  {...register("recipientName")}
                  type="text"
                  placeholder="Recipient's Name"
                  readOnly={isValidated}
                  className={`w-full p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none text-[15px] ${
                    isValidated ? "bg-gray-100 cursor-not-allowed" : ""
                  }`}
                />
                {errors.recipientName && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.recipientName.message}
                  </p>
                )}
              </div>
              <div className="mb-3">
                <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
                  Recipient's Address
                </label>
                <input
                  {...register("recipientAddress")}
                  type="text"
                  placeholder="Recipient's Address"
                  readOnly={isValidated}
                  className={`w-full p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none text-[15px] ${
                    isValidated ? "bg-gray-100 cursor-not-allowed" : ""
                  }`}
                />
                {errors.recipientAddress && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.recipientAddress.message}
                  </p>
                )}
              </div>

              <div className="mb-3">
                <div className="flex 2xl:flex-row flex-col 2xl:gap-2 gap-3">
                  <div className="2xl:w-[100%] w-full">
                    <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                      Recipient Mobile number
                      {errors.currency && (
                        <p className="text-red-500 text-sm mt-1">
                          {errors.currency.message}
                        </p>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative w-[30%]">
                        <CountryCodeSelector
                          onSelectionChange={(selection: string) => {
                            setCountrycode(selection);
                          }}
                          defaultValue="ZIM"
                        />
                      </div>
                      <input
                        {...register("mobileNumber")}
                        type="text"
                        placeholder="Enter Recipients mobile number"
                        className={`w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] ${
                          errors.mobileNumber
                            ? "border-red-500"
                            : "border-[#B2B2B2]"
                        }`}
                      />
                    </div>
                  </div>
                  {errors.mobileNumber && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.mobileNumber.message}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Side - Voucher Selection */}
        <div className="xl:w-1/2 bg-white 2xl:px-[50px] xl:px-[15px] px-[10px] py-[10px] rounded-[10px]">
          <div className="flex lg:flex-row flex-col lg:items-center justify-between mb-[30px]">
            <h2 className="text-[16px] font-semibold text-[#000] mb-[15px] lg:mb-0">
              Select Value ({watchedCurrency})
            </h2>

            <select
              className="w-full lg:max-w-[150px] p-[10px] bg-[#E9E9E9] text-[#535353] rounded-[10px]"
              {...register("currency")}
              onChange={(e) => {
                setValue("currency", e.target.value as "USD" | "ZIG");
                setSelectedVoucher("");
                setValue("voucher", "");
                setValue("customAmount", undefined);
                clearErrors("customAmount");
              }}
            >
              {availableCurrencies.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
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

          <div className="flex gap-[15px] flex-wrap mb-4">
            {watchedCurrency === "USD" ? (
              <VoucherSelector options={voucherOptionsUsd} register={register} />
            ) : (
              <VoucherSelector
                options={voucherOptionsZwg}
                register={register}
              />
            )}
          </div>

          {/* Custom Amount Input */}
          {selectedVoucherData === "own" && (
            <div className="mb-4">
              <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
                Enter Custom Amount ({watchedCurrency})
              </label>
              <input
                {...register("customAmount")}
                type="text"
                placeholder={`Enter amount (${limits.symbol}${limits.min.toFixed(
                  2
                )} - ${limits.symbol}${limits.max.toFixed(2)})`}
                className="w-full p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none text-[15px]"
              />
              {errors.customAmount && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.customAmount.message}
                </p>
              )}
            </div>
          )}

          {errors.voucher && (
            <p className="text-red-500 text-sm mt-1">
              {errors.voucher.message}
            </p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      {currentStep === 1 && (
        <div className="2xl:px-[50px] px-[20px] py-[10px] bg-white fixed bottom-0 left-0 right-0 lg:relative lg:shadow-none">
          <button
            type="submit"
            disabled={!isValidated || !watchedVoucher}
            className="cursor-pointer w-full bg-[#6634B1] hover:bg-[#EE34B1] text-white px-[15px] py-[10px] rounded-[10px] text-[16px] lg:text-[18px] transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {!isValidated
              ? "Please validate meter first"
              : !watchedVoucher
              ? "Please select amount"
              : "Confirm"}
          </button>
        </div>
      )}
    </form>
  );
};

export default StepOneFrom;
