"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import axiosInstance from "@/utils/axios";
import Link from "next/link";
import { Check, Phone, Calendar, CreditCard, User, MapPin, FileText } from "lucide-react";
import ProgressBar from "@/app/component/common/ProgressBar";
import { TransactionStatus } from "@/utils/transactionStatus";

type TxResponse = {
  error?: boolean;
  message?: string;
  responseData?: {
    txnId: string;
    senderId: string;
    recipient: {
      firstName: string;
      lastName: string;
      countryCode: string;
      mobile: string;
      city: string;
      purposeOfTransfer: string;
    };
    sendAmount: number;
    receivedAmount: number;
    fee: number;
    feeGBP: number;
    purchaseValueGBP: number;
    totalGBP: number;
    status: string;
    payment_gateway_status: string;
    payment_fullfillment_status : string;
    createdAt: string;
    updatedAt: string;
  };
};

type TransactionReceiptProps = {
  txnId: string;
};

const TransactionReceipt: React.FC<TransactionReceiptProps> = ({ txnId }) => {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [tx, setTx] = useState<TxResponse["responseData"] | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!txnId) {
      setErrMsg("No transaction selected.");
      return;
    }

    (async () => {
      setLoading(true);
      setErrMsg(null);
      try {
        const token = (session as any)?.user?.token as string;
        const res = await axiosInstance.post<TxResponse>(
          "users/fetch-transctions",
          { txnId },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res?.status === 200 && !res.data?.error && res.data?.responseData) {
          console.log("Transaction data:", res.data.responseData);
          setTx(res.data.responseData);
        } else {
          setErrMsg(
            res.data?.message || "Unable to fetch transaction details."
          );
        }
      } catch (e: any) {
        setErrMsg(e?.response?.data?.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    })();
  }, [txnId, session]);

  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const formatMobileNumber = (mobile: string, countryCode: string) => {
    const regex = new RegExp(`^\\+?${countryCode}`);
    const actualMobile = mobile.replace(regex, "");
    return `${countryCode}${actualMobile}`;
  };

  const getStatusText = (status: string) => {
    if (status === "PAYMENT_CONFIRMED") return "Payment successful";
    if (status === "PENDING_PAYMENT") return "Payment initiated";
    if (status === "FAILED_PAYMENT") return "Payment failed";
    return status.replace(/_/g, " ");
  };

  const getStatusDisplay = (status: string) => {
    if (status === "PAYMENT_CONFIRMED") return "Payment Successful";
    if (status === "PENDING_PAYMENT") return "Payment Initiated";
    if (status === "FAILED_PAYMENT") return "Payment Failed";
    return status.replace(/_/g, " ");
  };

  if (!txnId) {
    return (
      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden flex items-center justify-center h-64">
        <span className="text-gray-500">No transaction selected.</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden flex items-center justify-center h-64">
        <span className="text-gray-500">Loading...</span>
      </div>
    );
  }

  if (errMsg || !tx) {
    return (
      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden flex items-center justify-center h-64 text-center px-6">
        <span className="text-gray-500">{errMsg || "No data found."}</span>
      </div>
    );
  }

  const created = new Date(tx.createdAt);
  const createdStr = isNaN(created.getTime())
    ? tx.createdAt
    : created.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

  // Determine if payment was successful or failed
  const isSuccess = tx?.status === "PAYMENT_CONFIRMED";
  const isFailed = tx?.status === "FAILED_PAYMENT" || tx?.status === "PENDING_PAYMENT" || (tx?.status && tx.status !== "PAYMENT_CONFIRMED");

  return (
    <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden">
      {/* Header */}
      
      <div className="text-white p-6 text-center bg-[#6634B1] relative">
        <div className="absolute left-4 top-6">
          {/* <Link href="/dashboard">
            <i className="fa-solid fa-angle-left text-white text-[18px] cursor-pointer"></i>
          </Link> */}
        </div>
        <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Transaction confirmation</h1>
        <p className="text-blue-100 text-sm">{getStatusText(tx.status)}</p>
      </div>

      {/* Transaction Details */}
      <div className="p-6 space-y-4">
        {/* Amount */}
        <div className="text-center py-4 border-b border-gray-200">
          <p className="text-gray-600 text-sm mb-1">Amount paid</p>
          <p className="text-3xl font-bold text-gray-900">
            GBP {tx.sendAmount.toFixed(2)}
          </p>
        </div>

        {/* Transaction Info */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Transaction ID</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {tx.txnId}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Payment Status</span>
            </div>
            <span className={`font-mono text-sm font-semibold ${
              isSuccess ? "text-green-600" : isFailed ? "text-red-600" : "text-gray-900"
            }`}>
              {getStatusDisplay(tx.payment_gateway_status)}
              {TransactionStatus[tx.payment_gateway_status as keyof typeof TransactionStatus]}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Sender ID</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {tx.senderId}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Recipient</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              {tx.recipient?.firstName} {tx.recipient?.lastName}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Recipient Mobile</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {formatMobileNumber(tx.recipient?.mobile || "", tx.recipient?.countryCode || "")}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Recipient City</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              {tx.recipient?.city}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Purpose of Transfer</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              {tx.recipient?.purposeOfTransfer}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-600 text-sm">Received Amount</span>
            <span className="font-mono text-sm font-semibold text-gray-900">
              USD {tx.receivedAmount.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-600 text-sm">Purchase Value</span>
            <span className="font-mono text-sm font-semibold text-gray-900">
              GBP {tx.purchaseValueGBP.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-600 text-sm">Fees (GBP)</span>
            <span className="font-mono text-sm font-semibold text-gray-900">
              GBP {tx.fee.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-600 text-sm">Total (GBP)</span>
            <span className="font-mono text-sm font-semibold text-gray-900">
              GBP {tx.totalGBP.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Date & Time</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              {createdStr}
            </span>
          </div>
        </div>

        {/* Description */}
        <div className="pt-4 border-t border-gray-200">
          <p className="text-gray-600 text-sm mb-1">Description</p>
        </div>

        {/* Status */}
        <div className="flex items-center justify-center space-x-2 pt-4">
          <div
            className={`w-2 h-2 rounded-full ${
              isSuccess ? "bg-green-500" : isFailed ? "bg-red-500" : "bg-yellow-500"
            }`}
          ></div>
          <p className="text-gray-900 font-medium">
            {tx.status === "PAYMENT_CONFIRMED"
              ? "Payment has been successfully processed"
              : tx.status === "PENDING_PAYMENT"
              ? "Payment is being processed"
              : tx.status === "FAILED_PAYMENT"
              ? "Payment processing failed. Please try again."
              : "Transaction is pending"}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 p-4 text-center border-t border-gray-200">
        <p className="text-gray-500 text-xs mb-2">
          Keep this receipt for your records
        </p>
      </div>
      <div className="text-center mb-[20px] flex gap-3 justify-center">
        {isFailed && (
          <a
            href={`/send-money?retry=true&txnId=${encodeURIComponent(txnId)}`}
            className="px-6 py-2 rounded-lg bg-[#6634B1] hover:bg-[#EE34B1] text-white cursor-pointer transition-all duration-300 ease-in-out"
          >
            Retry Payment
          </a>
        )}
        <a
          href="/dashboard"
          className="px-6 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        >
          Back
        </a>
      </div>
    </div>
  );
};

export default TransactionReceipt;
