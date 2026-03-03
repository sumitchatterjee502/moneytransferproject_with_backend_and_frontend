"use client";
import React, { useEffect, useState } from "react";
import {
  stepOneFormSchema,
  type StepOneFormValues,
} from "../_schemas/stepOneForm.schema";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft } from "@fortawesome/free-solid-svg-icons";
import CountryCodeSelector from "@/app/(auth)/_components/CountryCodeSelector";
import { useForm, type SubmitHandler, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useSession } from "next-auth/react";
import {
  calculateExchange,
  listOfRecipient,
  getExchangeRateDetails,
  normalizeGraph,
  type ExchangeRateGraphV2,
  type ExchangeRateGraphV1,
} from "../../../../lib/api/sendMoney";
import {
  fetchSingleTransactionConfig,
  type TransactionConfigItem,
} from "../../../../lib/api/transactionConfig";
import RecipientChart from "../_section/RecipientChart";
import toast from "react-hot-toast";

interface StepOneFromProps {
  currentStep: number;
  onNextStep: (
    data: StepOneFormValues,
    meta: {
      youSend: string; // GBP amount user typed
      theyReceive: string; // USD amount calculated
      sendCurrency: string; // "GBP"
      receiveCurrency: string; // "USD"
      senderCountry: string; // "UK"
      receiveCountry: string; // "US"
    }
  ) => void;
  calculatedMoney: string;
  setCalculatedMoney: React.Dispatch<React.SetStateAction<string>>;
  setSelectedFname: React.Dispatch<React.SetStateAction<string>>;
  setSelectedLname: React.Dispatch<React.SetStateAction<string>>;
  setSelectedCity: React.Dispatch<React.SetStateAction<string>>;
  setSelectedMob: React.Dispatch<React.SetStateAction<string>>;
}

type RecentPaidItem = {
  firstName: string;
  city: string;
  mobile: string;
  image?: string;
  lastName: string;
};

type Side = "sender" | "receiver";

const DEFAULT_RECEIVE_METHOD = "Cash USD";

const roundToNearestTen = (value: number): number => {
  if (!Number.isFinite(value)) return value;

  const quotient = Math.floor(value / 10);
  const remainder = value - quotient * 10;

  // 10–15 -> 10, 15–20 -> 20
  if (remainder < 5) {
    return quotient * 10;
  } else {
    return (quotient + 1) * 10;
  }
};

const Currency: React.FC<StepOneFromProps> = ({
  currentStep,
  onNextStep,
  calculatedMoney,
  setCalculatedMoney,
  setSelectedFname,
  setSelectedLname,
  setSelectedCity,
  setSelectedMob,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    watch,
    setValue,
    setError,
    clearErrors,
  } = useForm<StepOneFormValues>({
    resolver: yupResolver(stepOneFormSchema) as Resolver<StepOneFormValues>,
    mode: "onChange",
    defaultValues: {
      receiveMethod: DEFAULT_RECEIVE_METHOD,
    },
  });

  const watchedSender = watch("sender");
  const watchedReceiver = watch("receiver");
  const watchedReceiveMethod = watch("receiveMethod");
  const lastEditedRef = React.useRef<Side | null>(null);
  const lastRoundedReceiverRef = React.useRef<string | null>(null);

  const { data: session } = useSession();

  // Corridors (selectors)
  const [senderCountry, setSenderCountry] = useState("UK");
  const [receiveCountry, setReceiveCountry] = useState("US");
  const [receiverLiveError, setReceiverLiveError] = useState<string>("");

  const [recentPaid, setRecentPaid] = useState<RecentPaidItem[]>([]);
  const [fxLabels, setFxLabels] = useState<string[]>([]);
  const [fxValues, setFxValues] = useState<number[]>([]);
  const [fxRateText, setFxRateText] = useState<string>("");
  const [fxTimestamp, setFxTimestamp] = useState<string | undefined>(undefined);
  const [fxRateValue, setFxRateValue] = useState<number | null>(null); // 1 GBP = fxRateValue USD
  const [calcLoading, setCalcLoading] = useState(false);
  const lastReqIdRef = React.useRef(0);

  // 🔹 Transaction config state (min/max/denomination in USD)
  const [txnConfig, setTxnConfig] = useState<TransactionConfigItem | null>(null);

  // ---------- FX graph ----------
  useEffect(() => {
    const token = session?.user?.token;
    if (!token) return;

    (async () => {
      try {
        const res = await getExchangeRateDetails(token);
        const rate =
          res?.data?.currentRate ??
          Number(res?.responseData?.[0]?.value ?? NaN);

        const { labels, values } = normalizeGraph(
          res.data.graph as ExchangeRateGraphV2 | ExchangeRateGraphV1
        );

        setFxLabels(labels);
        setFxValues(values);

        if (Number.isFinite(rate)) {
          setFxRateValue(rate); // numeric 1 GBP = rate USD
          setFxRateText(`1 GBP = ${rate} USD`);
        } else {
          setFxRateValue(null);
          setFxRateText("Rate unavailable");
        }

        setFxTimestamp(res?.data?.timestamp);
      } catch (e) {
        console.error("FX fetch failed", e);
        setFxRateValue(null);
      }
    })();
  }, [session?.user?.token]);

  // ---------- Transaction config (SEND_MONEY) ----------
  useEffect(() => {
    const token = session?.user?.token;
    if (!token) return;

    (async () => {
      try {
        const config = await fetchSingleTransactionConfig("SEND_MONEY", token);
        setTxnConfig(config);
      } catch (e) {
        console.error("Transaction config fetch failed", e);
      }
    })();
  }, [session?.user?.token]);

  // --- Helpers ---

  // Fixed currencies per side in your UI:
  // Left side (sender) = GBP, Right side (receiver) = USD
  const currencyForSide = (side: Side) => (side === "sender" ? "GBP" : "USD");

  // Build payload depending on which side user edited
  const buildPayload = (edited: Side, rawAmount: string) => {
    const amt = Number(String(rawAmount ?? "").replace(/[,\s]/g, ""));
    if (!Number.isFinite(amt)) return null;

    const sendAmount = amt;

    const senderCtry = edited === "sender" ? senderCountry : receiveCountry;
    const recipientCtry = edited === "sender" ? receiveCountry : senderCountry;
    const sendCcy = currencyForSide(edited);
    const recvCcy = currencyForSide(edited === "sender" ? "receiver" : "sender");

    return {
      sendAmount,
      senderCountry: senderCtry,
      recipientCountry: recipientCtry,
      receiveMethod: watchedReceiveMethod || DEFAULT_RECEIVE_METHOD,
      userId: session?.user?.userId as string,
      sendAmountCurrency: sendCcy, // GBP if left edited, USD if right
      receivedAmountCurrency: recvCcy, // USD if left edited, GBP if right
    };
  };

  // Single quote function
  const quote = async (edited: Side, amountStr: string) => {
    if (!session?.user?.token) return;
  
    const ok = await trigger("receiveMethod");
    if (!ok) return;
  
    const payload = buildPayload(edited, amountStr);
    if (!payload) {
      if (edited === "sender") {
        setValue("receiver", "", { shouldDirty: true, shouldValidate: true });
        setCalculatedMoney("");
      } else {
        setValue("sender", "", { shouldDirty: true, shouldValidate: true });
      }
      return;
    }
  
    const myReqId = ++lastReqIdRef.current;
    try {
      setCalcLoading(true);
      const res = await calculateExchange(session.user.token as string, payload);
      if (myReqId !== lastReqIdRef.current) return;
  
      if (edited === "sender") {
        // 💰 GBP typed → round USD to nearest 10
        const apiReceiveAmt = Number(res?.receiveAmount ?? 0);
        let receiveAmt = apiReceiveAmt;
  
        if (!Number.isFinite(receiveAmt) || receiveAmt <= 0) {
          setValue("receiver", "", { shouldDirty: true, shouldValidate: true });
          setCalculatedMoney("");
          return;
        }
  
        // 👇 use your roundToNearestTen helper
        receiveAmt = roundToNearestTen(receiveAmt);
  
        const otherAmount = receiveAmt.toFixed(2);
  
        setValue("receiver", otherAmount, {
          shouldDirty: true,
          shouldValidate: true,
        });
        setCalculatedMoney(otherAmount);
  
        setReceiverLiveError("");
        clearErrors("receiver");

        // If rounding changed the USD value (e.g. 19.50 -> 20.00),
        // re-quote using the rounded USD so the GBP field matches the real payable amount.
        const roundedChanged =
          Number.isFinite(apiReceiveAmt) &&
          apiReceiveAmt > 0 &&
          Math.abs(receiveAmt - apiReceiveAmt) >= 0.005;

        if (roundedChanged) {
          const payload2 = buildPayload("receiver", otherAmount);
          if (payload2) {
            const res2 = await calculateExchange(
              session.user.token as string,
              payload2
            );
            if (myReqId !== lastReqIdRef.current) return;

            const newSender = Number(res2?.receiveAmount ?? 0);
            if (Number.isFinite(newSender) && newSender > 0) {
              setValue("sender", newSender.toFixed(2), {
                shouldDirty: true,
                shouldValidate: true,
              });
            }
          }
        }
      } else {
        // edited === "receiver" → API gives GBP send amount
        const otherAmount = Number(res?.receiveAmount ?? 0).toFixed(2);
  
        setValue("sender", otherAmount, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    } catch (e) {
      if (myReqId !== lastReqIdRef.current) return;
      if (edited === "sender") {
        setValue("receiver", "", { shouldDirty: true, shouldValidate: true });
        setCalculatedMoney("");
      } else {
        setValue("sender", "", { shouldDirty: true, shouldValidate: true });
      }
      console.error("Quote failed", e);
    } finally {
      if (myReqId === lastReqIdRef.current) setCalcLoading(false);
    }
  };
  

  // --- Effects (debounced) ---

  // Sender (GBP) changed
  useEffect(() => {
    if (!session?.user?.token) return;
    const t = setTimeout(() => {
      if (lastEditedRef.current === "sender") {
        void quote("sender", watchedSender ?? "");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [
    watchedSender,
    watchedReceiveMethod,
    senderCountry,
    receiveCountry,
    session?.user?.token,
  ]);

  // Receiver (USD) changed
// Receiver (USD) changed
useEffect(() => {
  if (!session?.user?.token) return;

  const t = setTimeout(() => {
    if (lastEditedRef.current !== "receiver") return;

    const raw = String(watchedReceiver ?? "").replace(/[,\s]/g, "");
    const val = Number(raw);

    if (!Number.isFinite(val) || val <= 0) {
      lastRoundedReceiverRef.current = null;
      return;
    }

    const rounded = roundToNearestTen(val);
    const roundedStr = rounded.toFixed(2);

    if (lastRoundedReceiverRef.current === roundedStr) {
      return;
    }

    lastRoundedReceiverRef.current = roundedStr;

    if (roundedStr !== raw) {
      setValue("receiver", roundedStr, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    void quote("receiver", roundedStr);
  }, 400);

  return () => clearTimeout(t);
}, [
  watchedReceiver,
  watchedReceiveMethod,
  senderCountry,
  receiveCountry,
  session?.user?.token,
  setValue,
]);




  // 🔍 LIVE VALIDATION for receiver amount (USD)
  useEffect(() => {
    if (!txnConfig) return;

    const val = Number(String(watchedReceiver ?? "").replace(/[,\s]/g, ""));

    if (!watchedReceiver || !Number.isFinite(val)) {
      setReceiverLiveError("");
      clearErrors("receiver");
      return;
    }

    const min = parseFloat(txnConfig.minimumValue || "0");
    const max = parseFloat(txnConfig.maximumValue || "0");
    const step = parseFloat(txnConfig.minimumDenomination || "0");

    // MIN
    if (val < min) {
      const msg = `Minimum receive amount is ${min.toFixed(
        2
      )} ${txnConfig.currency}.`;
      setReceiverLiveError(msg);
      setError("receiver", { type: "manual", message: msg });
      return;
    }

    // MAX
    if (val > max) {
      const msg = `Maximum receive amount is ${max.toFixed(
        2
      )} ${txnConfig.currency}.`;
      setReceiverLiveError(msg);
      setError("receiver", { type: "manual", message: msg });
      return;
    }

    // STEP
    if (step > 0) {
      const decimals =
        (txnConfig.minimumDenomination.split(".")[1] || "").length;
      const factor = Math.pow(10, decimals);
      const scaledAmt = Math.round(val * factor);
      const scaledStep = Math.round(step * factor);

      if (scaledAmt % scaledStep !== 0) {
        const msg = `Amount must be in steps of ${step.toFixed(
          decimals
        )} ${txnConfig.currency}.`;
        setReceiverLiveError(msg);
        setError("receiver", { type: "manual", message: msg });
        return;
      }
    }

    setReceiverLiveError("");
    clearErrors("receiver");
  }, [watchedReceiver, txnConfig, clearErrors, setError]);

  // 🔍 LIVE VALIDATION for sender amount (GBP) using USD config + FX
// 🔍 LIVE VALIDATION for sender amount (GBP) using USD config + FX
useEffect(() => {
  if (!txnConfig || !fxRateValue) return;

  const rawSender = String(watchedSender ?? "").replace(/[,\s]/g, "");
  const valGbp = Number(rawSender);

  // Clear if empty or invalid
  if (!rawSender || !Number.isFinite(valGbp)) {
    clearErrors("sender");
    return;
  }

  // Prefer the actual USD field value if present (keeps in sync with API / user)
  const rawReceiver = String(watchedReceiver ?? "").replace(/[,\s]/g, "");
  const receiverUsd = Number(rawReceiver);

  let valUsd: number;
  if (Number.isFinite(receiverUsd) && receiverUsd > 0) {
    valUsd = receiverUsd;
  } else {
    valUsd = valGbp * fxRateValue;
  }

  const minUsd = parseFloat(txnConfig.minimumValue || "0");
  const maxUsd = parseFloat(txnConfig.maximumValue || "0");
  const stepUsd = parseFloat(txnConfig.minimumDenomination || "0");

  // Round to 2 decimals before step math (USD is 2-decimal currency)
  const round2 = (n: number) => Math.round(n * 100) / 100;
  valUsd = round2(valUsd);

  // helper to compute GBP equivalent for messages
  const minGbp = fxRateValue ? minUsd / fxRateValue : NaN;
  const maxGbp = fxRateValue ? maxUsd / fxRateValue : NaN;
  const stepGbp = fxRateValue ? stepUsd / fxRateValue : NaN;

  // MIN
  if (valUsd < minUsd) {
    const msg = Number.isFinite(minGbp)
      ? `Minimum send amount is ${minGbp.toFixed(
          2
        )} GBP (equivalent to ${minUsd.toFixed(2)} ${txnConfig.currency}).`
      : `Minimum send amount is equivalent to ${minUsd.toFixed(
          2
        )} ${txnConfig.currency}.`;
    setError("sender", { type: "manual", message: msg });
    return;
  }

  // MAX
  if (valUsd > maxUsd) {
    const msg = Number.isFinite(maxGbp)
      ? `Maximum send amount is ${maxGbp.toFixed(
          2
        )} GBP (equivalent to ${maxUsd.toFixed(2)} ${txnConfig.currency}).`
      : `Maximum send amount is equivalent to ${maxUsd.toFixed(
          2
        )} ${txnConfig.currency}.`;
    setError("sender", { type: "manual", message: msg });
    return;
  }

  // STEP — use 2 decimals for USD
  if (stepUsd > 0) {
    const factor = 100; // cents
    const scaledUsd = Math.round(valUsd * factor);
    const scaledStepUsd = Math.round(stepUsd * factor);

    if (scaledUsd % scaledStepUsd !== 0) {
      const msg = Number.isFinite(stepGbp)
        ? `Send amount must be in steps of ${stepGbp.toFixed(
            2
          )} GBP (equivalent to ${stepUsd.toFixed(2)} ${txnConfig.currency}).`
        : `Send amount must be in steps equivalent to ${stepUsd.toFixed(
            2
          )} ${txnConfig.currency}.`;
      setError("sender", { type: "manual", message: msg });
      return;
    }
  }

  // valid → clear sender error
  clearErrors("sender");
}, [watchedSender, watchedReceiver, txnConfig, fxRateValue, clearErrors, setError]);


  // Manual calculate button (currently not used)
  const handleCalculate = async (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>
  ) => {
    e.preventDefault();
    const side: Side = lastEditedRef.current ?? "sender";
    const amountStr =
      side === "sender" ? watchedSender ?? "" : watchedReceiver ?? "";
    await quote(side, amountStr);
  };

  // Recent recipients
  const recipients = async () => {
    const payload = { userId: session?.user?.userId };
    try {
      const res = await listOfRecipient(session?.user?.token as string, payload);
      setRecentPaid(res.responseData);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    if (session?.user?.token) recipients();
  }, [session]);

  // ---------- Submit with extra validation using transaction-config ----------
  const onSubmit: SubmitHandler<StepOneFormValues> = (data) => {
    if (!session?.user?.profile_complete_status) {
      toast.error("Please update your profile to continue");
      return;
    }

    // clear previous manual errors on receiver before new checks
    clearErrors("receiver");

    // Basic numeric validation for both fields (schema already covers this,
    // but we keep a safeguard for weird values)
    const sendAmt = Number(String(data.sender ?? "").replace(/[,\s]/g, ""));
    const recvAmt = Number(String(data.receiver ?? "").replace(/[,\s]/g, ""));

    if (!Number.isFinite(sendAmt) || sendAmt <= 0) {
      setError("sender", {
        type: "manual",
        message: "Please enter a valid amount to send in GBP.",
      });
      return;
    }

    if (!Number.isFinite(recvAmt) || recvAmt <= 0) {
      setError("receiver", {
        type: "manual",
        message: "Please enter a valid amount to receive in USD.",
      });
      return;
    }

    // 🔹 Validate against transaction-config with side-aware errors
    if (txnConfig) {
      const minUsd = parseFloat(txnConfig.minimumValue || "0");
      const maxUsd = parseFloat(txnConfig.maximumValue || "0");
      const stepUsd = parseFloat(txnConfig.minimumDenomination || "0");

      // pick which field to show error on
      const lastSide: Side = lastEditedRef.current ?? "sender";
      const errorField: "sender" | "receiver" =
        lastSide === "receiver" ? "receiver" : "sender";

      // usd values (receiver is already in USD, sender via fxRate)
      const recvUsd = recvAmt; // USD
      const sendUsd = fxRateValue ? sendAmt * fxRateValue : NaN;

      // helper to format side-specific messages
      const buildMessage = (type: "min" | "max" | "step") => {
        if (errorField === "receiver" || !fxRateValue) {
          // show pure USD message
          if (type === "min")
            return `Minimum receive amount is ${minUsd.toFixed(
              2
            )} ${txnConfig.currency}.`;
          if (type === "max")
            return `Maximum receive amount is ${maxUsd.toFixed(
              2
            )} ${txnConfig.currency}.`;
          if (type === "step") {
            const decimals =
              (txnConfig.minimumDenomination.split(".")[1] || "").length;
            return `Receive amount must be in steps of ${stepUsd.toFixed(
              decimals
            )} ${txnConfig.currency}.`;
          }
        } else {
          // last edited sender → show GBP-based message
          const minGbp = minUsd / fxRateValue;
          const maxGbp = maxUsd / fxRateValue;
          const stepGbp = stepUsd / fxRateValue;
          const decimals =
            (txnConfig.minimumDenomination.split(".")[1] || "").length;

          if (type === "min")
            return `Minimum send amount is ${minGbp.toFixed(
              2
            )} GBP (equivalent to ${minUsd.toFixed(2)} ${txnConfig.currency}).`;
          if (type === "max")
            return `Maximum send amount is ${maxGbp.toFixed(
              2
            )} GBP (equivalent to ${maxUsd.toFixed(2)} ${txnConfig.currency}).`;
          if (type === "step")
            return `Send amount must be in steps of ${stepGbp.toFixed(
              2
            )} GBP (equivalent to ${stepUsd.toFixed(
              decimals
            )} ${txnConfig.currency}).`;
        }
      };

      // Decide which USD value to validate against config
      // (both should be consistent, but we can prioritise receiver)
      const usdToValidate = recvUsd;

      // MIN
      if (usdToValidate < minUsd) {
        setError(errorField, {
          type: "manual",
          message: buildMessage("min")!,
        });
        return;
      }

      // MAX
      if (usdToValidate > maxUsd) {
        setError(errorField, {
          type: "manual",
          message: buildMessage("max")!,
        });
        return;
      }

      // STEP
      if (stepUsd > 0) {
        const decimals =
          (txnConfig.minimumDenomination.split(".")[1] || "").length;
        const factor = Math.pow(10, decimals);
        const scaled = Math.round(usdToValidate * factor);
        const scaledStep = Math.round(stepUsd * factor);

        if (scaled % scaledStep !== 0) {
          setError(errorField, {
            type: "manual",
            message: buildMessage("step")!,
          });
          return;
        }
      }
    }

    // Currencies are fixed: You Send = GBP, They Receive = USD
    if (data.sender && data.receiver) {
      onNextStep(data, {
        youSend: data.sender,
        theyReceive: data.receiver,
        sendCurrency: "GBP",
        receiveCurrency: "USD",
        senderCountry,
        receiveCountry,
      });
    } else {
      // generic fallback; most cases will be caught by field errors
      toast.error("Please enter an amount");
    }
  };

  const senderReg = register("sender");
  const receiverReg = register("receiver");

  return (
    <form id="moneyStep1" onSubmit={handleSubmit(onSubmit)}>
      <div
        className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5  lg:mb-[0px] mb-[70px] lg:mt-0 mt-[60px]"
        style={{ display: currentStep === 1 ? "flex" : "none" }}
      >
        <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
          <span className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
            <FontAwesomeIcon
              icon={faChevronLeft}
              className="text-[#000000] text-[14px]"
            />
          </span>
          <h2 className="text-center text-[18px] text-[#000] font-semibold">
            Send Money
          </h2>
        </div>

        {/* Left: Form */}
        <div className="xl:w-1/2  lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
          <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] md:mb-[20px] mb-[15px]">
            Currency &amp; Value
          </h2>

          <div className="w-full  bg-[#fff] 2xl:py-[20px] lg:py-[10px] py-[0]  2xl:px-[30px] lg:px-[15px] px-[0px] rounded-[10px] mb-[10px]">
            {/* You Send (GBP) */}
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                You Send
              </label>
              <div className="flex items-center gap-[10px]">
                <div className="min-w-[140px] w-[40%] border border-[#B2B2B2] rounded-[10px] lg:h-[60px] h-[50px]">
                  <CountryCodeSelector
                    onSelectionChange={(selection: string) => {
                      setSenderCountry(selection);
                    }}
                    defaultValue="GB"
                    isDisable={true}
                  />
                </div>
                <div className="flex items-center border border-[#B2B2B2] rounded-[10px] lg:h-[60px] h-[50px] w-full">
                  <input
                    {...senderReg}
                    onChange={(e) => {
                      lastEditedRef.current = "sender";
                      senderReg.onChange(e);
                    }}
                    type="text"
                    placeholder="Enter Amount"
                    className="w-full lg:px-[30px] px-[20px] py-[10px] bg-transparent focus:outline-none  2xl:text-[18px] lg:text-[16px] text-[14px] text-[#707070] h-full"
                  />
                  <span className="lg:min-w-[75px] min-w-[51px] lg:w-[75px] w-[51px] lg:px-[20px] px-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] text-[#707070] border-l border-[#999999]">
                    GBP
                  </span>
                </div>
              </div>
              {/* {errors.sender && (
                <p className="text-center text-red-500 text-sm mt-1">
                  {errors.sender.message}
                </p>
              )} */}
            </div>

            <div className="text-center text-sm">
              {fxRateText || "Rate unavailable"}
            </div>

            {/* They Receive (USD) */}
            <div>
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                They Receive
              </label>
              <div className="flex items-center gap-[10px]">
                <div className="min-w-[140px] w-[40%] border border-[#B2B2B2] rounded-[10px] lg:h-[60px] h-[50px]">
                  <CountryCodeSelector
                    onSelectionChange={(selection: string) => {
                      setReceiveCountry(selection);
                    }}
                    defaultValue="US"
                    isDisable={true}
                  />
                </div>
                <div className="flex items-center border border-[#B2B2B2] rounded-[10px] lg:h-[60px] h-[50px] w-full">
                  <input
                    {...receiverReg}
                    onChange={(e) => {
                      lastEditedRef.current = "receiver";
                      receiverReg.onChange(e);
                    }}
                    type="text"
                    placeholder="Enter Amount"
                    className="w-full lg:px-[30px] px-[20px] py-[10px] bg-transparent focus:outline-none  2xl:text-[18px] lg:text-[16px] text-[14px] text-[#707070] h-full"
                  />
                  <span className="lg:min-w-[75px] min-w-[51px] lg:w-[75px] w-[51px]  lg:px-[20px] px-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] text-[#707070] border-l border-[#999999]">
                    USD
                  </span>
                </div>
               
              </div>
              {errors.receiver && (
                  <p className="text-center text-red-500 text-sm mt-2">
                    {errors.receiver.message}
                  </p>
                )}
            </div>
          </div>

          {/* Receive Method */}
          <div className="w-full  bg-[#fff] 2xl:py-[20px] lg:py-[10px] py-[0]  2xl:px-[30px] lg:px-[15px] px-[0px] rounded-[10px] mb-[10px]">
          <div className="flex gap-[20px] items-center">
            <label className="lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
              Receive Method
            </label>

            <input
              type="hidden"
              {...register("receiveMethod")}
              value={DEFAULT_RECEIVE_METHOD}
            />

            <span className="w-[160px] rounded-[10px] lg:p-[12px] md:p-[10px] p-[8px] bg-[#E9E9E9] text-[#535353] lg:h-[56px] md:h-[50px] sm:h-[45px] lg:text-[18px] md:text-[16px] text-[15px] flex items-center">
              {DEFAULT_RECEIVE_METHOD}
            </span>

            {errors.receiveMethod && (
              <p className="text-red-500 text-sm mt-1">
                {errors.receiveMethod.message}
              </p>
            )}
          </div>

          </div>

          <p className="lg:text-center text-left xl:text-[18px] lg:text-[16px] text-[14px] text-[#6634B1] lg:mt-[40px] mt-[30px] lg:mb-[20px] mb-[10px]">
            Prices may vary slightly at time of order*
          </p>

          <div className="flex gap-[10px] items-center lg:px-[0px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
            <button
              type="submit"
              disabled={calcLoading}
              className="w-full bg-[#EE34B1] text-white lg:text-[18px] text-[16px]  px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center hover:bg-[#6634B1] transition-all duration-300 ease-in-out disabled:opacity-60 cursor-pointer"
            >
              Send Money
            </button>
          </div>
        </div>

        {/* Right: Chart */}
        <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px]  lg:rounded-[0] rounded-[10px] bg-white ">
          <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px]  md:mb-[20px] mb-[15px]">
            Conversion rate
          </h2>
          <RecipientChart
            labels={fxLabels}
            values={fxValues}
            rateText={fxRateText}
            timestamp={fxTimestamp}
          />
        </div>
      </div>
    </form>
  );
};

export default Currency;
