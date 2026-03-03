"use client";
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, {
  Column,
} from "../../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../../user-listing/_section/SearchBox";
import {
  fetchTransactions,
  TransactionFilters,
  statusHandle,
  transactionUpdateNotes,
} from "../../../../../lib/api/admin/transaction";
// import UpdateNotes from "./UpdateNotes";
import { useSearchParams } from "next/navigation";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
type Transaction = {
  id: number;
  notes: string;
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
  webHookStatus?: number;
  createdAt: string;
  updatedAt?: string;
};

const STATUS_LABEL: Record<number, string> = {
  0: "Pending",
  3: "Completed",
  2: "Failed",
  4: "Refunded",
};

const statusOptions = [
  { label: "REFUNDED", value: 4 },
  { label: "PENDING", value: 0 },
  { label: "COMPLETED", value: 3 },
  { label: "FAILED", value: 2 },
  { label: "CANCELLED", value: 6 }
];

// Transaction Type Options (Airtime and Electricity)
const typeOptions = [
  { label: "All", value: 0 }, // Added All option
  { label: "Airtime", value: 1 },
  { label: "Electricity", value: 2 },
];

// const statusBadge = (s?: number) => {
//   if (s === 3)
//     return <span className="text-green-600 font-medium">Success</span>;
//   if (s === 2) return <span className="text-red-600 font-medium">Failed</span>;
//   return <span className="text-amber-600 font-medium">Pending</span>;
// };
const statusBadge = (s?: number) => {
  if (s === 4) return <span className="font-medium">Refunded</span>;
  if (s === 0) return <span className="font-medium">Pending</span>;
  if (s === 3) return <span className="font-medium">Completed</span>;
  if (s === 2) return <span className="font-medium">Failed</span>;
  if (s === 6) return <span className="font-medium">Cancelled</span>
  return <span className="font-medium">Unknown</span>;
};

export default function PartnerAirElecContainer() {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;
  const [viewRow, setViewRow] = useState<Transaction | null>(null);
  const searchParams = useSearchParams();
  const partnerName = searchParams.get("partnerName");
  const initialType = (() => {
    const t = Number(searchParams.get("type"));
    return (t === 1 || t === 2) ? t : 0; // 0 = All
  })();
  // table data
  const [rows, setRows] = useState<Transaction[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [notes, setNotes] = useState<string | null>(null);
  const [txnId, setTxnId] = useState<number>(0);

  // filters (server-driven)
  const [filters, setFilters] = useState<TransactionFilters>({
    page: 1,
    limit: 10,
    startDate: "",
    endDate: "",
    type: initialType,
    // You can set defaults (uncomment as needed)
    // type: 2,
    // startDate: "2025-08-01",
    // endDate: "2025-08-21",
  });
  useEffect(() => {
    const t = Number(searchParams.get("type"));
    const safeType = (t === 1 || t === 2) ? t : 0;
    setFilters(prev => ({ ...prev, type: safeType, page: 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  // local UI state for search input
  const [searchText, setSearchText] = useState("");

  const setPatch = (patch: Partial<TransactionFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetchTransactions(token, { ...filters });
      const items: Transaction[] = res?.responseData?.transactions || [];
      console.log("Fetched transactions:", items);
      setRows(items);
      setTotal(res?.responseData?.total ?? undefined);
    } catch (e) {
      console.error("Error fetching transactions", e);
    } finally {
      setLoading(false);
    }
  }, [token, filters]); // Dependencies include filters (including startDate, endDate)

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleStatusChange = async (
    id: number,
    newStatus: number | undefined
  ) => {
    // if (!access_token) return;

    const option = statusOptions.find((opt) => opt.value === newStatus);
    if (!option) return;
    console.log("option change", option.label.toUpperCase());
    const payload = {
      transactionId: id,
      newStatus: option.label.toUpperCase(),
    };
    console.log("status Payload", payload);
    try {
      await statusHandle(session?.user.token as string, payload);
      await fetchList(); // refresh list
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  /* ---------------- Columns ---------------- */
  const columns: Column<Transaction>[] = [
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
      render: (t) => statusBadge(t.transactionStatus),
      // render: (row) => (
      //   <StatusSelect
      //     value={row.transactionStatus}
      //     onChange={(v) => {
      //       // here you can call API or update local state
      //       handleStatusChange(row.id, v);
      //     }}
      //     options={statusOptions}
      //   />
      // ),
    },
    {
      key: "transactionType",
      header: "Type",
      render: (t) => (
        <span>
          {t.transactionType == 1
            ? "Airtime"
            : t.transactionType == 2
              ? "Electricity"
              : "Send Money"}
        </span>
      ), // map to label if you have one
    },
    { key: "mno", header: "MNO" },
    { key: "mobile", header: "Mobile" },
    { key: "meterNumber", header: "Meter No." },
    {
      key: "createdAt",
      header: "Created At",
      render: (t) => new Date(t.createdAt).toLocaleString(),
      widthClass: "min-w-48",
    },
    // {
    //   key: "notes",
    //   header: "Notes",
    //   render: (row) => <span>{row.notes ? row.notes : ""}</span>,
    // },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <>
          <button
            type="button"
            className="px-3 py-1 rounded-lg border text-sm bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => setViewRow(row)}
            title="View details"
          >
            View
          </button>
          {/* <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => {
              setTxnId(row.id);
              setNotes(row.notes ? row.notes : " ");
            }}
          /> */}
        </>


      ),
    },
  ];

  /* ---------------- Toolbar (Search + Status) ---------------- */
  const toolbar = (
    <>
      <SearchBox
        value={searchText}
        onChange={setSearchText}
        onSubmit={(v) => setPatch({ keyword: v || undefined, page: 1 })}
        placeholder="Search"
      />
      <div className="flex flex-col md:flex-row gap-2 items-stretch md:items-center">
        {/* Transaction status: undefined=All, 0=Pending, 1=Success, 2=Failed */}
        <StatusSelect
          value={filters.status}
          onChange={(v) => setPatch({ status: v, page: 1 })}
          options={[
            { label: "All", value: undefined },
            { label: "Pending", value: 0 },
            { label: "Failed", value: 2 },
            { label: "Refunded", value: 4 },
            { label: "Cancelled", value: 6 },
            { label: "Completed", value: 3 },
          ]}
        />

        {/* Transaction Type: Airtime and Electricity */}
        {/* <StatusSelect
          value={filters.type}
          onChange={(v) => setPatch({ type: v, page: 1 })}
          options={typeOptions}
        /> */}

        {/* Start Date Picker */}
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setPatch({ startDate: e.target.value, page: 1 })}
          className="p-2 border rounded-md text-[14px]"
        />

        {/* End Date Picker */}
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setPatch({ endDate: e.target.value, page: 1 })}
          className="p-2 border rounded-md text-[14px]"
        />
      </div>
    </>
  );

  const handleUpdate = async (data: string) => {
    if (!token) return;
    const payload = {
      transactionId: txnId,
      notes: data,
    };
    try {
      const res = await transactionUpdateNotes(token, payload);
      console.log(res);
      await fetchList();
      setNotes(null);
    } catch (err) {
      console.log;
    }
  };

  return (
    <>
      <DashboardListing<Transaction>
        title={partnerName ? `${partnerName}'s Transactions`: "User Transactions"}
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

      {/* {notes && (
        <UpdateNotes
          notes={notes}
          onUpdate={(data: any) => handleUpdate(data)}
          onCancel={() => setNotes(null)}
        />
      )} */}
      {viewRow && (
        <ViewTxnModal row={viewRow} onClose={() => setViewRow(null)} />
      )}
    </>
  );
}
// 2) Replace ViewTxnModal with this version
function ViewTxnModal({
  row,
  onClose,
}: {
  row: Transaction;
  onClose: () => void;
}) {
  // lock scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const typeLabel =
    row.transactionType === 1
      ? "Airtime"
      : row.transactionType === 2
        ? "Electricity"
        : "Send Money";

  // some APIs return these extra fields — show only if present
  const fee = (row as any)?.fee;
  const exchangeRate = (row as any)?.exchangeRate;
  const totalPayable = (row as any)?.totalPayable;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white w-[95%] h-[70%] max-w-3xl rounded-xl shadow-2xl p-6">
        <div className="overflow-auto h-full">
          <button
            className="absolute top-3 right-2 text-gray-400 hover:text-gray-600 text-2xl leading-none"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>

          <h2 className="text-xl font-semibold mb-4">Transaction Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <Field label="Txn Ref" value={row.transactionRef} />
            <Field
              label="Status"
              value={
                row.transactionStatus === 4
                  ? "Refunded"
                  : row.transactionStatus === 0
                    ? "Pending"
                    : row.transactionStatus === 3
                      ? "Completed"
                      : row.transactionStatus === 2
                        ? "Failed"
                        : row.transactionStatus === 6
                          ? "Cancelled"
                          : "Unknown"
              }
            />
            <Field label="Type" value={typeLabel} />
            <Field
              label="Created At"
              value={new Date(row.createdAt).toLocaleString()}
            />
            <Field
              label="Updated At"
              value={row.updatedAt ? new Date(row.updatedAt).toLocaleString() : "—"}
            />

            <Field
              label="Amount"
              value={`${row.currency} ${Number(row.amount).toFixed(2)}`}
            />
            <Field label="Product ID" value={row.productId || "—"} />
            <Field label="Payment Ref" value={row.paymentRef || "—"} />
            <Field label="MNO" value={row.mno || "—"} />
            <Field label="Mobile" value={row.mobile || "—"} />
            <Field label="Meter No." value={row.meterNumber || "—"} />
            <Field label="Country Code" value={row.countryCode || "—"} />
            <Field
              label="Webhook Status"
              value={
                typeof row.webHookStatus === "number" ? row.webHookStatus : "—"
              }
            />
            <Field
              label="Description"
              value={row.transactionDescription || "—"}
            />

            {/* Optional financial breakdown (if your API includes them) */}
            {fee != null && (
              <Field
                label="Fee"
                value={typeof fee === "string" ? fee : String(fee)}
              />
            )}
            {exchangeRate != null && (
              <Field
                label="Exchange Rate"
                value={
                  typeof exchangeRate === "string"
                    ? exchangeRate
                    : String(exchangeRate)
                }
              />
            )}
            {totalPayable != null && (
              <Field
                label="Total Payable"
                value={
                  typeof totalPayable === "string"
                    ? totalPayable
                    : String(totalPayable)
                }
              />
            )}

            <div className="md:col-span-2 mt-2 border-t pt-2">
              <h3 className="font-medium mb-2">Notes</h3>
              <div className="rounded border p-2 min-h-[48px] text-gray-700 whitespace-pre-wrap">
                {row.notes || "—"}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <button
              className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2379]"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex flex-col">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium">{value ?? "—"}</span>
    </div>
  );
}
