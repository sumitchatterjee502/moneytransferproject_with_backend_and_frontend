"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { Column } from "../../user-listing/_section/DashboardListing";
import { SearchBox } from "../../user-listing/_section/SearchBox";
import { TransactionStatus } from "@/utils/transactionStatus";
import toast from "react-hot-toast";

type ReplayTransaction = {
  id: number;
  transactionRef?: string;
  txnId?: string;
  userId?: string;
  senderId?: string;
  amount?: number;
  sendAmount?: number;
  receivedAmount?: number;
  currency?: string;
  sendAmountCurrency?: string;
  receivedAmountCurrency?: string;
  transactionType: number;
  transactionStatus?: number;
  payment_fullfillment_status?: number;
  payment_gateway_status?: number;
  status?: string;
  createdAt: string;
  updatedAt?: string;
  recipient?: {
    firstName: string;
    lastName: string;
    mobile: string;
    city: string;
  };
  sender?: {
    username: string;
    email: string;
    mobile: string;
  };
  mno?: string;
  mobile?: string;
  meterNumber?: string;
  purposeOfTransfer?: string;
};

type ReplayFilters = {
  page: number;
  limit: number;
  transactionType?: number;
  startDate?: string;
  endDate?: string;
  keyword?: string;
};

const statusBadge = (status?: number) => {
  if (status === 1)
    return <span className="text-green-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus]}</span>;
  if (status === 2) return <span className="text-red-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus]}</span>;
  return <span className="text-red-600 font-medium">{TransactionStatus[status as keyof typeof TransactionStatus] ? TransactionStatus[status as keyof typeof TransactionStatus] : "N/A"}</span>;
};

const Replay = () => {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;

  // Table data
  const [rows, setRows] = useState<ReplayTransaction[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [filters, setFilters] = useState<ReplayFilters>({
    page: 1,
    limit: 10,
    transactionType: 3, // Default to send money
    startDate: "",
    endDate: "",
    keyword: undefined,
  });

  // Local UI state for search input
  const [searchText, setSearchText] = useState("");

  const setPatch = (patch: Partial<ReplayFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  // Add replay handler function
  const handleReplay = async (transaction: ReplayTransaction) => {
    if (!token) {
      toast.error("Authentication required");
      return;
    }

    console.log('transaction', transaction);
    

    try {
      // Show loading state
      toast.loading("Replaying transaction...", { id: `replay-${transaction.id}` });

      // Determine transaction_id based on transaction_type
      // If transaction_type is 3 (send money), use txnId, otherwise use transactionRef
      // const transaction_id = transaction.transactionType === 3 
      //   ? transaction.txnId 
      //   : transaction.transactionRef;

        const transaction_id = transaction.txnId 
        

      if (!transaction_id) {
        toast.error("Transaction ID not found", { id: `replay-${transaction.id}` });
        return;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transaction-replay`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            transaction_id: transaction_id,
            transaction_type: 3,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      toast.success(data?.message || "Transaction replayed successfully", {
        id: `replay-${transaction.id}`,
      });

      // Refresh the list after successful replay
      fetchList();
    } catch (error: any) {
      console.error("Error replaying transaction", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to replay transaction";
      toast.error(errorMessage, { id: `replay-${transaction.id}` });
    }
  };

  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const payload: ReplayFilters = {
        page: filters.page,
        limit: filters.limit,
        transactionType: filters.transactionType,
      };

      // Add optional fields only if they have values
      if (filters.startDate) payload.startDate = filters.startDate;
      if (filters.endDate) payload.endDate = filters.endDate;
      if (filters.keyword) payload.keyword = filters.keyword;

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_ADMIN_API_URL}admin/transactions/filtered`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const items: ReplayTransaction[] = data?.responseData?.transactions || data?.transactions || [];
      setRows(items);
      setTotal(data?.responseData?.total ?? data?.total ?? undefined);
    } catch (error) {
      console.error("Error fetching replay transactions", error);
      toast.error("Failed to fetch transactions");
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Columns configuration
  const columns: Column<ReplayTransaction>[] = [
    {
      key: "txnId",
      header: "Txn ID",
      render: (t) => <span>{t.txnId || t.transactionRef || "—"}</span>,
    },
    {
      key: "userId",
      header: "User ID",
      render: (t) => <span>{t.userId || t.senderId || "—"}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      render: (t) => {
        if (t.sendAmount) {
          return (
            <span>
              {t.sendAmountCurrency} {Number(t.sendAmount).toFixed(2)}
            </span>
          );
        }
        return (
          <span>
            {t.currency} {Number(t.amount || 0).toFixed(2)}
          </span>
        );
      },
    },
    {
      key: "receivedAmount",
      header: "Received Amount",
      render: (t) => {
        if (t.receivedAmount) {
          return (
            <span>
              {t.receivedAmountCurrency} {Number(t.receivedAmount).toFixed(2)}
            </span>
          );
        }
        return <span>—</span>;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (t) => {
        if (t.payment_fullfillment_status !== undefined) {
          return statusBadge(t.payment_fullfillment_status);
        }
        if (t.status) {
          return <span className="text-gray-600">{t.status}</span>;
        }
        return <span>—</span>;
      },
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
            : t.transactionType === 3
            ? "Send Money"
            : "Unknown"}
        </span>
      ),
    },
    {
      key: "recipient",
      header: "Recipient",
      render: (t) => {
        if (t.recipient) {
          return (
            <span>
              {t.recipient.firstName} {t.recipient.lastName}
            </span>
          );
        }
        return <span>—</span>;
      },
    },
    { key: "mno", header: "MNO", render: (t) => <span>{t.mno || "—"}</span> },
    { key: "mobile", header: "Mobile", render: (t) => <span>{t.mobile || t.recipient?.mobile || "—"}</span> },
    { key: "meterNumber", header: "Meter No.", render: (t) => <span>{t.meterNumber || "—"}</span> },
    {
      key: "createdAt",
      header: "Created At",
      render: (t) => new Date(t.createdAt).toLocaleString(),
      widthClass: "min-w-48",
    },
    {
      key: "actions",
      header: "Actions",
      render: (t) => (
        <button
          onClick={() => handleReplay(t)}
          className="px-3 py-1.5 rounded-lg bg-[#5B2E91] text-white cursor-pointer rounded-md"
          title="Replay Transaction"
        >
          Replay
        </button>
      ),
    },
  ];

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <SearchBox
        value={searchText}
        onChange={setSearchText}
        onSubmit={(v) => setPatch({ keyword: v || undefined, page: 1 })}
        placeholder="Search by Txn ID, User ID..."
      />

      {/* Transaction Type */}
      <select
        value={filters.transactionType ?? ""}
        onChange={(e) =>
          setPatch({
            transactionType: e.target.value ? Number(e.target.value) : undefined,
            page: 1,
          })
        }
        className="border rounded-lg px-3 py-2 text-[14px]"
      >
        <option value="">All Types</option>
        <option value="1">Airtime</option>
        <option value="2">Electricity</option>
        <option value="3">Send Money</option>
      </select>

      {/* Start Date */}
      <input
        type="date"
        value={filters.startDate || ""}
        onChange={(e) => setPatch({ startDate: e.target.value || undefined, page: 1 })}
        className="p-2 border rounded-md text-[14px]"
        placeholder="Start Date"
      />

      {/* End Date */}
      <input
        type="date"
        value={filters.endDate || ""}
        onChange={(e) => setPatch({ endDate: e.target.value || undefined, page: 1 })}
        className="p-2 border rounded-md text-[14px]"
        placeholder="End Date"
      />
    </div>
  );

  return (
    <DashboardListing<ReplayTransaction>
      title="Replay Transactions"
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
  );
};

export default Replay;
