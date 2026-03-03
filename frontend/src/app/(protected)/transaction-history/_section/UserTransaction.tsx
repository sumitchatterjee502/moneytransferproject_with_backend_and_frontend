"use client";
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { Column } from "../_section/DashboardListing";
import { SearchBox, StatusSelect } from "../_section/SearchBox";
import {
  fetchTransactions,
  TransactionFilters,
} from "../../../../lib/api/transactions";
import toast from "react-hot-toast";
import { signOut } from "next-auth/react";
import { TransactionStatus } from "@/utils/transactionStatus";

type Transaction = {
  id: number;
  productId?: string;
  transactionRef: string;
  paymentRef?: string | null;
  transactionType: number; // e.g., 1=Topup, 2=Electricity, etc (adjust labels as needed)
  userId: string;
  mno?: string;
  currency: string;
  mobile?: string;
  meterNumber?: string;
  countryCode?: string;
  amount: string; // comes as string from API
  transactionDescription?: string;
  transactionStatus: number; // 0=pending, 1=success, 2=failed (adjust if different)
  payment_fullfillment_status: number;
  payment_gateway_status: number;
  webHookStatus?: number;
  createdAt: string;
  updatedAt?: string;
};

type SendMoneyTransaction = {
  id: number;
  txnId: string;
  senderId: string;
  recipientId: number;
  sendAmount: number;
  receivedAmount: number;
  sendAmountCurrency: string;
  receivedAmountCurrency: string;
  fee: number;
  exchangeRate: number;
  totalPayable: number;
  status: string;
  purposeOfTransfer: string;
  payment_fullfillment_status: number;
  payment_gateway_status: number;
  createdAt: string;
  updatedAt: string;
  recipient: {
    id: number;
    firstName: string;
    lastName: string;
    mobile: string;
    city: string;
  };
};

const STATUS_LABEL: Record<number, string> = {
  0: "Pending",
  3: "Success",
  2: "Failed",
};

const statusBadge = (s?: number) => {
  if (s === 1)
    return <span className="text-green-600 font-medium">{TransactionStatus[s as keyof typeof TransactionStatus]}</span>;
  if (s === 2) return <span className="text-red-600 font-medium">{TransactionStatus[s as keyof typeof TransactionStatus]}</span>;
  return <span className="text-red-600 font-medium">{TransactionStatus[s as keyof typeof TransactionStatus] ? TransactionStatus[s as keyof typeof TransactionStatus] : "N/A"}</span>;
};

const sendMoneyStatusBadge = (status: number) => {
  if (status === 1)
    return <span className="text-green-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus]}</span>;
  if (status === 2) return <span className="text-red-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus]}</span>;
  return <span className="text-red-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus] ? TransactionStatus[status as keyof typeof TransactionStatus] : "N/A"}</span>;
};

// Added Transaction Type Options (All, Airtime, Electricity, Send Money)
const typeOptions = [
  { label: "All", value: undefined }, // Show all types
  { label: "Airtime", value: 1 },
  { label: "Electricity", value: 2 },
  { label: "Send Money", value: 3 },
];

// Define a union type that supports both Transaction and SendMoneyTransaction
type TransactionOrSendMoney = Transaction | SendMoneyTransaction;

const transactionColumns: Column<Transaction>[] = [
  { key: "transactionRef", header: "Txn Ref" },
  { key: "userId", header: "User ID" },
  {
    key: "amount",
    header: "Amount",
    render: (t) => (
      <span>
        {t.currency} {Number(t.amount).toFixed(2)}
      </span>
    ),
  },
  {
    key: "transactionStatus",
    header: "Status",
    render: (t) => statusBadge(t.payment_fullfillment_status),
  },
  {
    key: "transactionType",
    header: "Type",
    render: (t) => (
      <span>
        {t.transactionType === 1
          ? "Airtime"
          : t.transactionType === 2
          ? "Electricity"
          : "Send Money"}
      </span>
    ),
  },
  { key: "mno", header: "MNO" },
  { key: "mobile", header: "Mobile" },
  { key: "meterNumber", header: "Meter No." },
  {
    key: "createdAt",
    header: "Created At",
    render: (t) => {
      const d = new Date(t.createdAt);
      const day = d.getDate().toString().padStart(2, '0');
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    },
    widthClass: "min-w-48",
  },
];

const sendMoneyColumns: Column<SendMoneyTransaction>[] = [
  { key: "txnId", header: "Txn Id" },
  {
    key: "recipient",
    header: "Recipient Name",
    render: (t) => (
      <span>
        {t.recipient?.firstName && t.recipient?.lastName
          ? `${t.recipient.firstName} ${t.recipient.lastName}`
          : t.recipient?.firstName || ""}
      </span>
    ),
  },
  {
    key: "sendAmount",
    header: "Send Amount",
    render: (t) => (
      <span>
        {t.sendAmountCurrency} {Number(t.sendAmount).toFixed(2)}
      </span>
    ),
  },
  {
    key: "receivedAmount",
    header: "Received Amount",
    render: (t) => (
      <span>
        {t.receivedAmountCurrency} {Number(t.receivedAmount).toFixed(2)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (t) => sendMoneyStatusBadge(t.payment_fullfillment_status as string),
  },
  { key: "purposeOfTransfer", header: "Purpose of Transfer" },
  {
    key: "actions",
    header: "Actions",
    render: (t) => {
      // Show refund button only when payment_fullfillment_status is 3 or 4
      if (t.payment_fullfillment_status === 3 || t.payment_fullfillment_status === 4) {
        return (
          <button
            onClick={() => handleRefundClick(t)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Refund
          </button>
        );
      }
      return null;
    },
  },
];

export default function UserTransaction() {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;

  // table data
  const [rows, setRows] = useState<(Transaction | SendMoneyTransaction)[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  // filters (server-driven)
  const [filters, setFilters] = useState<TransactionFilters>({
    page: 1,
    limit: 10,
    type: undefined,
    status: undefined,
  });

  // local UI state for search input
  const [searchText, setSearchText] = useState("");

  // Refund modal state
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<SendMoneyTransaction | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);

  const setPatch = (patch: Partial<TransactionFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const fetchList = useCallback(async () => {
    if (filters.type === 3) return; // Skip if "Send Money" is selected, handled separately
    if (!token) return;
    setLoading(true);
    try {
      filters.keyword = session?.user?.userId;
      const res = await fetchTransactions(token, { ...filters });
      const items: Transaction[] = res?.responseData?.transactions || [];
      setRows(items);
      setTotal(res?.responseData?.total ?? undefined);
    } catch (e) {
      console.error("Error fetching transactions", e);
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  // Fetch Send Money transactions specifically
  const fetchSendMoneyTransactions = useCallback(async () => {
    if (filters.type !== 3) return; // Only fetch if "Send Money" is selected
    if (!token) return;
    setLoading(true);
    try {
      const sendMoneyRes = await fetch(
        `${process.env.NEXT_PUBLIC_ADMIN_API_URL}v1/users/sendmoney/transactions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Add your token here if required for auth
          },
          body: JSON.stringify({
            userId: session?.user?.userId, // Pass the user's ID
            page: filters.page,
            limit: filters.limit,
            status: filters.status,
            // Optionally, you can also pass status, startDate, and endDate if needed
            // status: "PENDING_PAYMENT", // Example status
            // startDate: "2025-09-01",
            // endDate: "2025-10-07"
          }),
        }
      );

      const sendMoneyData = await sendMoneyRes.json();
      const items: SendMoneyTransaction[] =
        sendMoneyData?.responseData?.transactions || [];
      setRows(items); // Set the data from Send Money API
      setTotal(sendMoneyData?.responseData?.total ?? undefined); // Set total count
    } catch (error) {
      console.error("Error fetching send money transactions", error);
      if (
        error?.response?.data?.message === "Session Expired" &&
        error?.response?.data?.responseData?.[0]?.message === "jwt expired"
      ) {
          toast.error("Session expired! Please log in again.");
          signOut({ callbackUrl: "/signin" });
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Trigger the appropriate API based on filters
  useEffect(() => {
    if (filters.type === 3) {
      fetchSendMoneyTransactions(); // Fetch Send Money transactions
    } else {
      fetchList(); // Fetch general transaction list
    }
  }, [filters, fetchList, fetchSendMoneyTransactions]);

  // Handle refund button click - open modal
  const handleRefundClick = (transaction: SendMoneyTransaction) => {
    setSelectedTransaction(transaction);
    setRefundReason("");
    setIsRefundModalOpen(true);
  };

  // Handle refund submission
  const handleRefundSubmit = async () => {
    if (!token) {
      toast.error("You are not authenticated.");
      return;
    }

    if (!selectedTransaction) {
      toast.error("No transaction selected.");
      return;
    }

    if (!refundReason.trim()) {
      toast.error("Please provide a reason for the refund.");
      return;
    }

    setIsSubmittingRefund(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_ADMIN_API_URL}v1/users/refund/initiate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            txnId: selectedTransaction.txnId,
            reason: refundReason.trim(),
          }),
        }
      );

      const data = await response.json();

      if (response.ok && !data.error) {
        toast.success(data.message || "Refund request submitted successfully");
        setIsRefundModalOpen(false);
        setSelectedTransaction(null);
        setRefundReason("");
        // Refresh the list
        if (filters.type === 3) {
          fetchSendMoneyTransactions();
        }
      } else {
        toast.error(data.message || "Failed to submit refund request");
      }
    } catch (error) {
      console.error("Error processing refund:", error);
      toast.error("An error occurred while processing the refund");
    } finally {
      setIsSubmittingRefund(false);
    }
  };

  // Close refund modal
  const handleCloseRefundModal = () => {
    if (!isSubmittingRefund) {
      setIsRefundModalOpen(false);
      setSelectedTransaction(null);
      setRefundReason("");
    }
  };

  /* ---------------- Toolbar (Search + Status) ---------------- */
  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <SearchBox
        value={searchText}
        onChange={setSearchText}
        onSubmit={(v) => setPatch({ keyword: v || undefined, page: 1 })}
        placeholder="Search by userId/txnRef…"
      />

      {/* Transaction Type: All, Airtime, Electricity, Send Money */}
      <StatusSelect
        value={filters.type}
        onChange={(v) => setPatch({ type: v, page: 1 })}
        options={typeOptions}
      />

      {/* Transaction status: undefined=All, 0=Pending, 1=Success, 2=Failed */}
      <StatusSelect
        value={filters.status}
        onChange={(v) => setPatch({ status: v, page: 1 })}
        options={[
          { label: "All", value: undefined },
        
          { label: "Completed", value: 1 },
          { label: "Failed", value: 2 },
          { label: "Pending", value: 3 },
        
          { label: "Refund Requested", value: 7 },
          { label: "Refunded", value: 6 },
        
          { label: "Pending Verification", value: 9 },
          { label: "Pending Collection", value: 10 },
        
          { label: "Rejected", value: 12 },
          { label: "N/A", value: 11 },
        ]}
        
      />
    </div>
  );

  // Use useMemo to compute the columns based on the filter type
  const columns = useMemo(() => {
    if (filters?.type === 3) {
      // Need to bind handleRefundClick to the component context
      return sendMoneyColumns.map(col => {
        if (col.key === "actions") {
          return {
            ...col,
            render: (t: SendMoneyTransaction) => {
              if (t.payment_fullfillment_status === 3 || t.payment_fullfillment_status === 4) {
                return (
                  <button
                    onClick={() => handleRefundClick(t)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Refund
                  </button>
                );
              }
              return null;
            },
          };
        }
        return col;
      }) as Column<TransactionOrSendMoney>[];
    }
    return transactionColumns as Column<TransactionOrSendMoney>[];
  }, [filters?.type]);

  return (
    <>
      <DashboardListing<TransactionOrSendMoney>
        title="All Transactions"
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        emptyMessage="No transactions found"
        toolbar={toolbar}
        onPageChange={(page) => setPatch({ page })}
        onLimitChange={(limit) => setPatch({ limit, page: 1 })}
      />

      {/* Refund Modal */}
      {isRefundModalOpen && selectedTransaction && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={handleCloseRefundModal}
          />
          <div className="relative bg-white w-[92%] max-w-lg rounded-xl shadow-2xl p-6">
            <button
              className="absolute top-3 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none"
              aria-label="Close"
              onClick={handleCloseRefundModal}
              disabled={isSubmittingRefund}
            >
              ×
            </button>

            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Request Refund
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction ID
                </label>
                <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900">
                  {selectedTransaction.txnId}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Enter reason for refund..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5B2E91] focus:border-transparent resize-none"
                  disabled={isSubmittingRefund}
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleCloseRefundModal}
                disabled={isSubmittingRefund}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2379] transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                onClick={handleRefundSubmit}
                disabled={isSubmittingRefund || !refundReason.trim()}
              >
                {isSubmittingRefund ? (
                  <>
                    <span className="animate-spin inline-block size-4 border-[2px] border-current border-t-transparent rounded-full" />
                    Submitting...
                  </>
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
