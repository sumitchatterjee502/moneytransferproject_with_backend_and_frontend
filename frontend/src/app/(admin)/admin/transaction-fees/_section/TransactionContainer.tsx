"use client";

import React from "react";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, {
  Column,
} from "../../user-listing/_section/DashboardListing";
import {
  CreateTransactionPayload,
  fetchTransactionList,
  transactionFeesFilters,
  transactionFeesHistoryList,
  transactionFeesHistoryFilters,
  transactionCreate,
} from "@/lib/api/admin/transactionFeesApi";

import AddTransaction from "./AddTransaction";

type Creator = {
  email: string;
  username: string;
};

type TransactionFee = {
  id: number;
  feeType: "FLAT" | "PERCENTAGE"; // Could be either 'FLAT' or 'PERCENTAGE'
  transactionType: "SEND_MONEY" | "AIRTIME" | "ELECTRICITY"; // Add more transaction types if applicable
  feeValue: string; // Fee value (e.g., "2.500000")
  currency: string; // Currency used for the transaction (e.g., "GBP")
  minimumFee: string | null; // Minimum fee, if applicable
  maximumFee: string | null; // Maximum fee, if applicable
  startDate: string; // ISO 8601 start date (e.g., "2025-10-14T12:19:58.000Z")
  endDate: string | null; // ISO 8601 end date (or null if not set)
  isActive: boolean; // Is the fee active or not
  createdBy: number; // ID of the creator
  description: string; // Description of the fee
  createdAt: string; // Creation timestamp (ISO 8601 format)
  updatedAt: string; // Last update timestamp (ISO 8601 format)
  creator: Creator; // Creator information (email and username)
};

const TransactionContainer = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [add, setAdd] = useState(false);
  const [rows, setRows] = useState<TransactionFee[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const { data: session } = useSession();
  const access_token = session?.user?.token as string | undefined;
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [showFilterForm, setShowFilterForm] = useState(false);

  // filters (server-driven)
  const [filters, setFilters] = useState<transactionFeesFilters>({
    page: 1,
    limit: 50,
  });

  //   // filters for history data
  const [historyFilters, setHistoryFilters] =
    useState<transactionFeesHistoryFilters>({
      page: 1,
      limit: 50,
    });

  const setPatch = (patch: Partial<transactionFeesFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const setHistoryPatch = (patch: Partial<transactionFeesHistoryFilters>) =>
    setHistoryFilters((p) => ({ ...p, ...patch }));

  const fetchTransactionFeesList = useCallback(async () => {
    console.log("Fetching exchange rates with filters:", access_token);

    if (!access_token) return;
    setLoading(true);
    try {
      //const res = await fetchExchangeRateList(access_token, { ...filters });
      const res = isHistoryView
        ? await transactionFeesHistoryList(access_token, {
            ...historyFilters,
          })
        : await fetchTransactionList(access_token, { ...filters }); // Current Exchange Rate API
      const items: TransactionFee[] = res?.responseData?.data || [];
      console.log(res);
      setRows(items);
      setTotal(res?.responseData?.pagination?.totalItems ?? undefined);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [access_token, filters, historyFilters, isHistoryView]);

  useEffect(() => {
    fetchTransactionFeesList();
  }, [fetchTransactionFeesList]);

  const formatTwoDecimals = (val: string | number) => {
    const num = Number(val);
    if (isNaN(num)) return val;
    return num.toFixed(2); // always 2 decimals
  };
  
  const columns: Column<TransactionFee>[] = [
    { key: "feeType", header: "Fee Type" },
    { key: "transactionType", header: "Transaction Type" },
     {
    key: "feeValue",
    header: "Fee Value",
    render: (t) => <span>{formatTwoDecimals(t.feeValue)}</span>,
  },
    { key: "currency", header: "Currency" },
    {
      key: "minimumFee",
      header: "Minimum Fee",
      render: (t) =>
        t.minimumFee !== null
          ? formatTwoDecimals(t.minimumFee)
          : "N/A",
    },
    {
      key: "maximumFee",
      header: "Maximum Fee",
      render: (t) =>
        t.maximumFee !== null
          ? formatTwoDecimals(t.maximumFee)
          : "N/A",
    },
    {
      key: "startDate",
      header: "Start Date",
      render: (t) => new Date(t.startDate).toLocaleDateString(),
    },
    {
      key: "endDate",
      header: "End Date",
      render: (t) =>
        t.endDate ? new Date(t.endDate).toLocaleDateString() : "N/A",
    },
    {
      key: "isActive",
      header: "Status",
      render: (t) => (t.isActive ? "Active" : "Inactive"),
    },
    {
      key: "createdBy",
      header: "Created By",
      render: (t) => <span>{t.creator.email}</span>, // Access creator.email
    },
    {
      key: "createdAt",
      header: "Created At",
      render: (t) => new Date(t.createdAt).toLocaleString(),
    },
    {
      key: "updatedAt",
      header: "Updated At",
      render: (t) => new Date(t.updatedAt).toLocaleString(),
    },
    {
      key: "description",
      header: "Description",
      render: (t) => <span>{t.description}</span>,
    },
  ];

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      {/* Fee Type Select */}
      <div>
        <select
          value={
            isHistoryView
              ? historyFilters.feeType
              : filters.feeType
          }
          onChange={(e) => {
            if (isHistoryView) {
              setHistoryPatch({ feeType: e.target.value, page: 1 }); // Update history filter
            } else {
              setPatch({ feeType: e.target.value, page: 1 }); // Update current filter
            }
          }}
          className="w-full border rounded-lg px-3 py-2"
        >
          <option value="">All</option>
          <option value="FLAT">FLAT</option>
          <option value="PERCENTAGE">PERCENTAGE</option>
        </select>
      </div>

      {/* Transaction Type Select */}
      <div>
        <select
          value={isHistoryView ? historyFilters.transactionType : filters.transactionType}
          onChange={(e) => {
            if (isHistoryView) {
              setHistoryPatch({ transactionType: e.target.value, page: 1 }); // Update history filter
            } else {
              setPatch({ transactionType: e.target.value, page: 1 }); // Update current filter
            }
          }}
          className="w-full border rounded-lg px-3 py-2 cursor-pointer"
        >
          <option value="">All</option>
          <option value="SEND_MONEY">SEND MONEY</option>
          <option value="AIRTIME">AIRTIME</option>
          <option value="ELECTRICITY">ELECTRICITY</option>
        </select>
      </div>

      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => {
          // Toggle between History and Current
          setIsHistoryView((prev) => !prev);

          // Reset the filters for both Fee Type and Transaction Type to "All"
          setFilters({ feeType: "", transactionType: "", page: 1, limit: 50 });

          // Reset the history filters as well when toggling views
          setHistoryFilters({
            feeType: "",
            transactionType: "",
            page: 1,
            limit: 50,
          });
        }}
      >
        {isHistoryView ? "View Transaction Fees" : "View History"}
      </button>

      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => setAdd(true)}
      >
        + Add Transaction Fees
      </button>
    </div>
  );

  const handleCreate = async (data: CreateTransactionPayload) => {
    if (!access_token) return;
    try {
      const res = await transactionCreate(data, access_token);
      console.log(res);
      await fetchTransactionFeesList();
      setAdd(false);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <>
      <DashboardListing<TransactionFee>
        title={isHistoryView ? "Transaction Fees History" : "Transaction Fees List"}
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        toolbar={toolbar}
        emptyMessage="No transactions found"
        onPageChange={(page) => {
          // Update the correct filter based on the view (history or current)
          if (isHistoryView) {
            setHistoryPatch({ page }); // Update historyFilters when history view is active
          } else {
            setPatch({ page }); // Update filters when current exchange rates are shown
          }
        }}
        onLimitChange={(limit) => {
          // Update the correct filter based on the view (history or current)
          if (isHistoryView) {
            setHistoryPatch({ limit, page: 1 }); // Update historyFilters with new limit
          } else {
            setPatch({ limit, page: 1 }); // Update filters with new limit and reset page to 1
          }
        }}
      />

      {add && (
        <AddTransaction onSave={handleCreate} onCancel={() => setAdd(false)} />
      )}
    </>
  );
};

export default TransactionContainer;
