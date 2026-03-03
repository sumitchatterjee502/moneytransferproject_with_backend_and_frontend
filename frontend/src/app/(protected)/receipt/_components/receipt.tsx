"use client"

import React, { useState, useEffect } from 'react';
import { Check, Phone, Calendar, CreditCard, User } from 'lucide-react';
import axiosInstance from "@/utils/axios";
import { useSession } from "next-auth/react";
import { useDispatch, useSelector } from "react-redux";
import { setTransactionDetails } from "@/lib/store/slices/airtime-bill-slice";
import { FetchTransactionHistoryApi } from '@/lib/api/fetchTransactionApi';
import { TransactionStatus } from '@/utils/transactionStatus';

export default function TransactionReceipt() {
  const [transactionData, setTransactionData] = useState<any>(null);

  const dispatch = useDispatch();
  const transactionRef = useSelector(
    (state: any) => state.airtimeBill.transactionRef
  );

  console.log("transactionRef", transactionRef);
  
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  useEffect(() => {
    if (!transactionRef) return;
    (async () => {
      setLoading(true);
      try {
        const token = session?.user?.token as string;
        const payload = {transactionRef: transactionRef}
        const data = await FetchTransactionHistoryApi(payload, token)

        if (!data?.error && data?.responseData?.length) {
          const tx = data.responseData[0];
          setTransactionData(tx);
        }
      } catch {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    })();
  }, [transactionRef, session]);

  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  if (loading) {
    return (
      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden flex items-center justify-center h-64">
        <span className="text-gray-500">Loading...</span>
      </div>
    );
  }

  if (!transactionData) {
    return (
      <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden flex items-center justify-center h-64">
        <span className="text-gray-500">No transaction data found.</span>
      </div>
    );
  }

  // feeDetails comes from the API as a JSON string (sometimes double-encoded).
  const feeDetails = (() => {
    const raw = transactionData?.feeDetails;
    if (!raw) return null;
    if (typeof raw === "object") return raw; // already parsed upstream
    if (typeof raw !== "string") return null;
    try {
      // Example: "\"{\\\"currency\\\":\\\"GBP\\\"}\"" -> first parse -> string -> second parse -> object
      const first = JSON.parse(raw);
      return typeof first === "string" ? JSON.parse(first) : first;
    } catch {
      return null;
    }
  })();

  const formatMoney2 = (value: unknown) => {
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return String(value ?? "");
    return n.toFixed(2);
  };

  return (
    <div className="max-w-md mx-auto bg-white shadow-2xl rounded-lg overflow-hidden">
      {/* Header */}
      <div className="text-white p-6 text-center bg-[#6634B1]">
        <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Transaction confirmation</h1>
        <p className="text-blue-100 text-sm">{transactionData.transactionStatus == 3 ? `Payment successful`: transactionData.transactionStatus == "1" ? `Payment initiated` : `Payment failed`}</p>
      </div>

      {/* Transaction Details */}
      <div className="p-6 space-y-4">
        {/* Amount */}
        <div className="text-center py-4 border-b border-gray-200">
          <p className="text-gray-600 text-sm mb-1">Transaction Amount</p>
          <p className="text-3xl font-bold text-gray-900">
            {feeDetails?.currency ?? transactionData.currency}{" "}
            {formatMoney2(transactionData.totalPayable)}
          </p>
        </div>

        {/* Transaction Info */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Transaction reference</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {transactionData.transactionRef}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Payment Status</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {transactionData.payment_gateway_status ? TransactionStatus[transactionData.payment_gateway_status as keyof typeof TransactionStatus] : "Failed"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Fullfillment Status</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {transactionData.payment_fullfillment_status ? TransactionStatus[transactionData.payment_fullfillment_status as keyof typeof TransactionStatus] : "Failed"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Service Provider</span>
            </div>
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
              {transactionData.mno}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Recipient Mobile Number</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {transactionData.countryCode}{transactionData.mobile}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {/* <Phone className="w-4 h-4 text-gray-400" /> */}
              <span className="text-gray-600 text-sm">Meter / Account Number</span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {transactionData.transactionType === 2 ? transactionData.meterNumber : transactionData.transactionType === 3 ? 'N/A' : transactionData.countryCode + transactionData.mobile}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-gray-600 text-sm">Send Value</span>
            <span className="font-mono text-sm font-semibold text-gray-900">
            {transactionData.currency} {transactionData.amount}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-gray-600 text-sm">Date & Time</span>
            </div>
            <span className="text-sm font-semibold text-gray-900">
              {currentDate}
            </span>
          </div>
        </div>

        {/* Description */}
        {/* <div className="pt-4 border-t border-gray-200">
          <p className="text-gray-600 text-sm mb-1">Description</p>
          
        </div> */}

        {/* Status */}
        {/* <div className="flex items-center justify-center space-x-2 pt-4">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <p className="text-gray-900 font-medium">
            {transactionData.transactionDescription}
          </p>
        </div> */}
      </div>

      {/* Footer */}
      <div className="bg-gray-50 p-4 text-center border-t border-gray-200">
        <p className="text-gray-500 text-xs mb-2">
          Keep this receipt for your records
        </p>
        {/* <p className="text-gray-400 text-xs">
          Transaction ID: {transactionData.id}
        </p> */}
      </div>
      <div className="text-center mb-[20px] flex gap-3 justify-center">
        {transactionData.transactionStatus !== 3 && transactionData.transactionStatus !== "3" && transactionRef && (
          <a
            href={
              transactionData.transactionType === 2
                ? `/electricity-bill?retry=true&transactionRef=${encodeURIComponent(transactionRef)}`
                : `/send-airtime?retry=true&transactionRef=${encodeURIComponent(transactionRef)}`
            }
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
}