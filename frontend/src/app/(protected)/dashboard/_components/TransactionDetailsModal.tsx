"use client";

import React, { useState, useEffect } from 'react';
import { Check, Phone, Calendar, CreditCard, User, X, ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useSession } from "next-auth/react";
import { FetchTransactionHistoryApi } from '@/lib/api/fetchTransactionApi';
import { TransactionStatus } from "@/utils/transactionStatus";

interface TransactionDetailsModalProps {
  transactionRef: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function TransactionDetailsModal({
  transactionRef,
  isOpen,
  onClose,
}: TransactionDetailsModalProps) {
  const [transactionData, setTransactionData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  useEffect(() => {
    if (!isOpen || !transactionRef) return;
    
    const fetchTransactionDetails = async () => {
      setLoading(true);
      try {
        const token = session?.user?.token as string;
        const payload = { transactionRef: transactionRef };
        console.log("payload", payload);
        console.log("token", token);
        const data = await FetchTransactionHistoryApi(payload, token);

        // Handle both response structures: array directly or transactions array
        if (!data?.error) {
          let tx = null;
          if (Array.isArray(data?.responseData)) {
            // If responseData is an array directly
            tx = data.responseData[0];
          } else if (data?.responseData?.transactions && Array.isArray(data.responseData.transactions)) {
            // If responseData has a transactions array
            tx = data.responseData.transactions[0];
          }
          
          if (tx) {
            setTransactionData(tx);
          }
        }
      } catch (error) {
        console.error("Error fetching transaction details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactionDetails();
  }, [transactionRef, isOpen, session]);

  // Lock scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      const prevBody = document.body.style.overflow;
      const prevHtml = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevBody || '';
        document.documentElement.style.overflow = prevHtml || '';
      };
    }
  }, [isOpen]);

  // Close on ESC key
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-md rounded-lg shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <svg
                className="animate-spin h-10 w-10 text-[#6634B1] mx-auto mb-4"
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
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                ></path>
              </svg>
              <p className="text-gray-500">Loading transaction details...</p>
            </div>
          </div>
        ) : !transactionData ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-500">No transaction data found.</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="text-white p-6 text-center bg-[#6634B1]">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold mb-2">Transaction Details</h1>
              <p className="text-blue-100 text-sm">
                {transactionData.transactionStatus == 3 || transactionData.transactionStatus == "3"
                  ? `Payment successful`
                  : transactionData.transactionStatus == "1" || transactionData.transactionStatus == 1
                  ? `Payment initiated`
                  : `Payment failed`}
              </p>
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

                {transactionData.mno && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 text-sm">Service Provider</span>
                    </div>
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                      {transactionData.mno}
                    </span>
                  </div>
                )}

                {/* {transactionData.userId && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 text-sm">User ID</span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {transactionData.userId}
                    </span>
                  </div>
                )} */}

                {(transactionData.mobile || transactionData.countryCode) && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 text-sm">Recipient Mobile Number</span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {transactionData.countryCode || ''}{transactionData.mobile || ''}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {/* <Phone className="w-4 h-4 text-gray-400" /> */}
                    <span className="text-gray-600 text-sm">Meter / Account Number</span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-gray-900">
                    {transactionData.transactionType === 2 ? transactionData.meterNumber : transactionData.transactionType === 3 ? transactionData.recipient.mobile : transactionData.countryCode + transactionData.mobile}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600 text-sm">Send Value</span>
                  <span className="font-mono text-sm font-semibold text-gray-900">
                  {transactionData.transactionType == 3 ? transactionData.ReceivedCurrency : transactionData.currency} {transactionData.amount}
                  </span>
                </div>

                {/* {transactionData.currency && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">Purchase Currency</span>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {transactionData.currency}
                    </span>
                  </div>
                )} */}

                {/* {transactionData.fee && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">Fees(GBP)</span>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {feeDetails?.currency ?? transactionData.currency}{" "}
                      {formatMoney2(transactionData.fee)}
                    </span>
                  </div>
                )} */}

                {/* {transactionData.totalPayable && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">Total(GBP)</span>
                    <span className="font-mono text-sm font-semibold text-gray-900">
                      {transactionData.totalPayable}
                    </span>
                  </div>
                )} */}

                {transactionData.createdAt && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600 text-sm">Date & Time</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      {formatDate(transactionData.createdAt)}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              {/* {transactionData.transactionDescription && (
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-gray-600 text-sm mb-1">Description</p>
                  <div className="flex items-center space-x-2 pt-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <p className="text-gray-900 font-medium">
                      {transactionData.transactionDescription}
                    </p>
                  </div>
                </div>
              )} */}

              {/* Payment Gateway Logs */}
              {transactionData.paymentGatewayLogs && transactionData.paymentGatewayLogs.length > 0 && (
                <PaymentGatewayLogsSection logs={transactionData.paymentGatewayLogs} />
              )}

              {/* Fullfilment Logs */}
              {/* {transactionData.FullfilmentLog &&
                transactionData.FullfilmentLog.length > 0 && (
                  <FullfilmentLogsSection logs={transactionData.FullfilmentLog} />
                )} */}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 p-4 text-center border-t border-gray-200">
              <p className="text-gray-500 text-xs mb-2">
                Keep this receipt for your records
              </p>
            </div>

            {/* Close Button */}
            <div className="p-4 border-t border-gray-200">
              <button
                onClick={onClose}
                className="w-full px-6 py-2 rounded-lg bg-[#6634B1] hover:bg-[#5B2E91] text-white font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Payment Gateway Logs Component
interface PaymentGatewayLog {
  id: number;
  transactionRef: string;
  transactionStatus: string | null;
  endpoint: string;
  requestPayload: string;
  responsePayload: string;
  statusCode: number;
  createdAt: string;
}

interface PaymentGatewayLogsSectionProps {
  logs: PaymentGatewayLog[];
}

function PaymentGatewayLogsSection({ logs }: PaymentGatewayLogsSectionProps) {
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

  const toggleLog = (logId: number) => {
    setExpandedLogs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(logId)) {
        newSet.delete(logId);
      } else {
        newSet.add(logId);
      }
      return newSet;
    });
  };

  const formatJSON = (jsonString: string) => {
    if (!jsonString) return 'N/A';
    try {
      // Try to parse the JSON string
      const parsed = JSON.parse(jsonString);
      // Return formatted JSON
      return JSON.stringify(parsed, null, 2);
    } catch (error) {
      // If parsing fails, try to handle escaped JSON strings
      try {
        // Remove extra escaping if present
        const unescaped = jsonString.replace(/\\"/g, '"').replace(/\\n/g, '\n');
        const parsed = JSON.parse(unescaped);
        return JSON.stringify(parsed, null, 2);
      } catch {
        // If still fails, return the original string
        return jsonString;
      }
    }
  };

  const formatRequestPayload = (jsonString: string) => {
    if (!jsonString) return 'N/A';
    try {
      // Try to parse the JSON string
      const parsed = JSON.parse(jsonString);
      // Remove headers property if it exists
      if (parsed.headers) {
        delete parsed.headers;
      }
      // Return formatted JSON without headers
      return JSON.stringify(parsed, null, 2);
    } catch (error) {
      // If parsing fails, try to handle escaped JSON strings
      try {
        // Remove extra escaping if present
        const unescaped = jsonString.replace(/\\"/g, '"').replace(/\\n/g, '\n');
        const parsed = JSON.parse(unescaped);
        // Remove headers property if it exists
        if (parsed.headers) {
          delete parsed.headers;
        }
        return JSON.stringify(parsed, null, 2);
      } catch {
        // If still fails, return the original string
        return jsonString;
      }
    }
  };

  const isSuccessStatus = (statusCode: number) => {
    return statusCode >= 200 && statusCode < 300;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="pt-4 border-t border-gray-200">
      <h3 className="text-[16px] font-semibold text-[#6634B1] mb-3">
        Payment Gateway Logs ({logs.length})
      </h3>
      <div className="space-y-3">
        {logs.map((log, index) => {
          const isExpanded = expandedLogs.has(log.id);
          const isSuccess = isSuccessStatus(log.statusCode);
          
          return (
            <div
              key={log.id || index}
              className={`border rounded-lg overflow-hidden transition-all ${
                isSuccess
                  ? 'border-green-200 bg-green-50/50'
                  : 'border-red-200 bg-red-50/50'
              }`}
            >
              {/* Log Header */}
              <button
                onClick={() => toggleLog(log.id)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-opacity-80 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {isSuccess ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${
                        isSuccess ? 'text-green-700' : 'text-red-700'
                      }`}>
                        {isSuccess ? 'Success' : 'Failed'}
                      </span>
                      <span className="text-xs text-gray-500">
                        Status: {log.statusCode}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 truncate mt-1">
                      {log.endpoint}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDate(log.createdAt)}
                    </p>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                )}
              </button>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="px-4 pb-4 space-y-3 border-t border-gray-200 bg-white">
                  {/* Endpoint */}
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-1">Endpoint:</p>
                    <p className="text-xs text-gray-600 break-all bg-gray-50 p-2 rounded">
                      {log.endpoint}
                    </p>
                  </div>

                  {/* Request Payload */}
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-1">Request Payload:</p>
                    <pre className="text-xs text-gray-600 bg-gray-50 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto">
                      {formatRequestPayload(log.requestPayload)}
                    </pre>
                  </div>

                  {/* Response Payload */}
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-1">Response Payload:</p>
                    <pre className={`text-xs p-3 rounded overflow-x-auto max-h-60 overflow-y-auto ${
                      isSuccess
                        ? 'bg-green-50 text-green-900'
                        : 'bg-red-50 text-red-900'
                    }`}>
                      {formatJSON(log.responsePayload)}
                    </pre>
                  </div>

                  {/* Status Code */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <span className="text-xs font-semibold text-gray-700">Status Code:</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded ${
                      isSuccess
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {log.statusCode}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Fullfilment Logs Component
interface FullfilmentLog {
  request_payload: string;
  endpoint: string;
  response_payload: string;
  fullfilment_partner_name: string;
  status_code: number;
  userid: string;
  txntype: string;
  txnno: string;
}

// interface FullfilmentLogsSectionProps {
//   logs: FullfilmentLog[];
// }

// function FullfilmentLogsSection({ logs }: FullfilmentLogsSectionProps) {
//   const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

//   const toggleLog = (index: number) => {
//     setExpandedLogs((prev) => {
//       const newSet = new Set(prev);
//       if (newSet.has(index)) {
//         newSet.delete(index);
//       } else {
//         newSet.add(index);
//       }
//       return newSet;
//     });
//   };

//   const formatJSON = (jsonString: string) => {
//     if (!jsonString) return 'N/A';
//     try {
//       const parsed = JSON.parse(jsonString);
//       return JSON.stringify(parsed, null, 2);
//     } catch {
//       try {
//         const unescaped = jsonString.replace(/\\"/g, '"').replace(/\\n/g, '\n');
//         const parsed = JSON.parse(unescaped);
//         return JSON.stringify(parsed, null, 2);
//       } catch {
//         return jsonString;
//       }
//     }
//   };

//   const isSuccessStatus = (statusCode: number) => {
//     return statusCode >= 200 && statusCode < 300;
//   };

//   return (
//     <div className="pt-4 border-t border-gray-200">
//       <h3 className="text-[16px] font-semibold text-[#6634B1] mb-3">
//         Fullfilment Logs ({logs.length})
//       </h3>
//       <div className="space-y-3">
//         {logs.map((log, index) => {
//           const isExpanded = expandedLogs.has(index);
//           const isSuccess = isSuccessStatus(log.status_code);

//           return (
//             <div
//               key={index}
//               className={`border rounded-lg overflow-hidden transition-all ${
//                 isSuccess
//                   ? 'border-green-200 bg-green-50/50'
//                   : 'border-red-200 bg-red-50/50'
//               }`}
//             >
//               {/* Log Header */}
//               <button
//                 onClick={() => toggleLog(index)}
//                 className="w-full px-4 py-3 flex items-center justify-between hover:bg-opacity-80 transition-colors"
//               >
//                 <div className="flex items-center gap-3 flex-1 min-w-0">
//                   {isSuccess ? (
//                     <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
//                   ) : (
//                     <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
//                   )}
//                   <div className="flex-1 min-w-0 text-left">
//                     <div className="flex items-center gap-2">
//                       <span
//                         className={`text-sm font-semibold ${
//                           isSuccess ? 'text-green-700' : 'text-red-700'
//                         }`}
//                       >
//                         {isSuccess ? 'Success' : 'Failed'}
//                       </span>
//                       <span className="text-xs text-gray-500">
//                         Status: {log.status_code}
//                       </span>
//                     </div>
//                     <p className="text-xs text-gray-600 truncate mt-1">
//                       {log.fullfilment_partner_name || log.endpoint}
//                     </p>
//                     <p className="text-xs text-gray-500 mt-1 break-all">
//                       Txn: {log.txnno} • Type: {log.txntype} • User: {log.userid}
//                     </p>
//                   </div>
//                 </div>
//                 {isExpanded ? (
//                   <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
//                 ) : (
//                   <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
//                 )}
//               </button>

//               {/* Expanded Content */}
//               {isExpanded && (
//                 <div className="px-4 pb-4 space-y-3 border-t border-gray-200 bg-white">
//                   {/* Endpoint */}
//                   <div>
//                     <p className="text-xs font-semibold text-gray-700 mb-1">
//                       Endpoint:
//                     </p>
//                     <p className="text-xs text-gray-600 break-all bg-gray-50 p-2 rounded">
//                       {log.endpoint}
//                     </p>
//                   </div>

//                   {/* Request Payload */}
//                   <div>
//                     <p className="text-xs font-semibold text-gray-700 mb-1">
//                       Request Payload:
//                     </p>
//                     <pre className="text-xs text-gray-600 bg-gray-50 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto">
//                       {formatJSON(log.request_payload)}
//                     </pre>
//                   </div>

//                   {/* Response Payload */}
//                   <div>
//                     <p className="text-xs font-semibold text-gray-700 mb-1">
//                       Response Payload:
//                     </p>
//                     <pre
//                       className={`text-xs p-3 rounded overflow-x-auto max-h-60 overflow-y-auto ${
//                         isSuccess
//                           ? 'bg-green-50 text-green-900'
//                           : 'bg-red-50 text-red-900'
//                       }`}
//                     >
//                       {formatJSON(log.response_payload)}
//                     </pre>
//                   </div>
//                 </div>
//               )}
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// }

