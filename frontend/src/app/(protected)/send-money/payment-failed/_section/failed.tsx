// src/app/(protected)/send-money/payment-failed/_section/failed.tsx
"use client";

import React from "react";
import Link from "next/link";

// 🔴 REMOVED: useSearchParams import

type PaymentFailedProps = {
  txnId?: string;
};

const PaymentFailedPage: React.FC<PaymentFailedProps> = ({ txnId }) => {
  return (
    <div className="max-w-xl mx-auto bg-white shadow-2xl rounded-lg overflow-hidden mt-10">
      {/* Header */}
      <div className="bg-red-600 text-white p-6 text-center relative">
        <h1 className="text-2xl font-bold mb-2">Payment Failed</h1>
        <p className="text-sm opacity-90">
          Your payment could not be completed.
        </p>
        {txnId && (
          <p className="text-xs opacity-90 mt-2">
            Transaction reference: <span className="font-mono">{txnId}</span>
          </p>
        )}
      </div>

      {/* Body */}
      <div className="p-6 space-y-4">
        <p className="text-gray-700 text-sm">
          We were unable to process your payment. This can happen due to:
        </p>
        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
          <li>Insufficient funds</li>
          <li>Incorrect card details</li>
          <li>Bank or issuer declining the transaction</li>
          <li>Temporary network or gateway issues</li>
        </ul>

        <p className="text-gray-700 text-sm mt-3">
          You can try again with the same card, use a different card, or contact
          your bank if the issue persists.
        </p>
      </div>

      {/* Footer actions */}
      <div className="bg-gray-50 p-4 flex flex-col sm:flex-row gap-3 justify-center border-t border-gray-200">
        <Link
          href="/send-money"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#6634B1] text-white text-sm font-semibold hover:bg-[#EE34B1] transition-colors"
        >
          Try Again
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default PaymentFailedPage;
