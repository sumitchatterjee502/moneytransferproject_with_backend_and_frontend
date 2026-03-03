"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import DashboardListing, {
  Column,
} from "../../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../../user-listing/_section/SearchBox";
import {
  fetchTransactions,
  TransactionFilters,
  statusHandle,
  transactionUpdateNotes,
  fetchTransactionNotes,
} from "../../../../../lib/api/admin/transaction";
import type { TransactionNote } from "../../../../../lib/api/admin/transaction";
import UpdateNotes from "./UpdateNotes";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { TransactionStatus } from "@/utils/transactionStatus";
import { statusSelectOptions } from "@/utils/statusSelect";
import { exportToExcel, type ExportColumn } from "@/utils/exportToExcel";
import { toast } from "react-hot-toast";
import { ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from "lucide-react";
const NotesTrailModal = dynamic(
  () => import("../../user-listing/_section/NotesTrailModal"),
  {
    ssr: false,
  }
);

type Transaction = {
  id: number;
  notes: string;
  productId?: string;
  transactionRef: string;
  paymentRef?: string | null;
  transactionType: number; // e.g., 1=Topup, 2=Electricity, etc
  userId: string;
  mno?: string;
  currency: string;
  mobile?: string;
  meterNumber?: string;
  countryCode?: string;
  amount: string; // comes as string from API
  transactionDescription?: string;
  transactionStatus: number; // 0=pending, 1=success, 2=failed (adjust if different)
  payment_gateway_status: number;
  payment_fullfillment_status: number;
  webHookStatus?: number;
  createdAt: string;
  updatedAt?: string;
};

// Optional: describes the actual API shape you showed
type FetchTransactionNotesResponse = {
  error: boolean;
  message: string;
  responseData?: {
    notes: TransactionNote[];
  };
};

// 1=Airtime, 2=Electricity → "AIRTIME_ELECTRICITY"; everything else → "SEND_MONEY"
function mapTxnTypeForNotes(
  n: number | undefined
): "AIRTIME_ELECTRICITY" | "SEND_MONEY" {
  if (n === 1 || n === 2) return "AIRTIME_ELECTRICITY";
  return "SEND_MONEY";
}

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
  { label: "CANCELLED", value: 6 },
];

// Transaction Type Options (Airtime and Electricity)
const typeOptions = [
  { label: "All", value: 0 },
  { label: "Airtime", value: 1 },
  { label: "Electricity", value: 2 },
];
const getTxnStatusLabel = (s?: number) => {
  if (s == null) return "N/A";
  return TransactionStatus[String(s)] ?? "N/A";
};

const statusBadge = (s?: number) => {
  const label = getTxnStatusLabel(s);

  if (s === 1)
    return <span className="text-green-600 font-medium">{label}</span>;

  if (s === 2)
    return <span className="text-red-600 font-medium">{label}</span>;

  return <span className="text-gray-600 font-medium">{label}</span>;
};

export default function UserTransaction() {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;

  const [viewRow, setViewRow] = useState<Transaction | null>(null);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  const [notes, setNotes] = useState<string | null>(null);
  const [txnId, setTxnId] = useState<number>(0);

  const [notesModal, setNotesModal] = useState<{
    id: number;
    txnType: number | undefined;
  } | null>(null);

  const [exporting, setExporting] = useState(false);

  // filters (server-driven)
  const [filters, setFilters] = useState<TransactionFilters>({
    page: 1,
    limit: 10,
    startDate: "",
    endDate: "",
    type: 0,
  });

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
  }, [token, filters]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleStatusChange = async (
    id: number,
    newStatus: number | undefined
  ) => {
    const option = statusOptions.find((opt) => opt.value === newStatus);
    if (!option) return;

    const payload = {
      transactionId: id,
      newStatus: option.label.toUpperCase(),
    };

    try {
      await statusHandle(session?.user.token as string, payload);
      await fetchList(); // refresh list
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  // Export to Excel function
  const handleExportToExcel = async () => {
    if (!token) {
      toast.error("Authentication required");
      return;
    }

    if (rows.length === 0) {
      toast.error("No data to export");
      return;
    }

    setExporting(true);
    try {
      // Fetch all data with current filters (no pagination limit)
      const exportFilters: TransactionFilters = {
        ...filters,
        page: 1,
        limit: 10000, // Large limit to get all records, adjust based on your API
      };

      const res = await fetchTransactions(token, exportFilters);
      const allTransactions: Transaction[] = res?.responseData?.transactions || [];

      if (allTransactions.length === 0) {
        toast.error("No transactions found to export");
        setExporting(false);
        return;
      }

      // Define export columns matching the table columns
      const exportColumns: ExportColumn<Transaction>[] = [
        { key: "transactionRef", header: "Transaction Reference" },
        { key: "userId", header: "User ID" },
        {
          key: "amount",
          header: "Amount",
          accessor: (row) => `${row.currency} ${Number(row.amount).toFixed(2)}`,
        },
        {
          key: "payment_gateway_status",
          header: "Status",
          accessor: (row) => getTxnStatusLabel(row.payment_gateway_status),
        },
        {
          key: "transactionType",
          header: "Type",
          accessor: (row) => {
            if (row.transactionType === 1) return "Airtime";
            if (row.transactionType === 2) return "Electricity";
            return "Send Money";
          },
        },
        { key: "mno", header: "MNO" },
        { key: "mobile", header: "Mobile" },
        { key: "meterNumber", header: "Meter Number" },
        {
          key: "createdAt",
          header: "Created At",
          accessor: (row) => new Date(row.createdAt).toLocaleString(),
        },
        { key: "paymentRef", header: "Payment Reference" },
        { key: "productId", header: "Product ID" },
        { key: "countryCode", header: "Country Code" },
        {
          key: "transactionStatus",
          header: "Transaction Status",
          accessor: (row) => {
            const status = row.transactionStatus;
            if (status === 0) return "Pending";
            if (status === 1) return "Success";
            if (status === 2) return "Failed";
            if (status === 3) return "Completed";
            if (status === 4) return "Refunded";
            if (status === 6) return "Cancelled";
            return "Unknown";
          },
        },
        {
          key: "updatedAt",
          header: "Updated At",
          accessor: (row) => row.updatedAt ? new Date(row.updatedAt).toLocaleString() : "—",
        },
      ];

      // Generate filename with date
      const dateStr = new Date().toISOString().split("T")[0];
      const filename = `transactions_${dateStr}.xlsx`;

      // Export to Excel
      exportToExcel(allTransactions, exportColumns, filename);
      toast.success(`Exported ${allTransactions.length} transactions successfully`);
    } catch (error: any) {
      console.error("Export error:", error);
      toast.error(error?.message || "Failed to export transactions");
    } finally {
      setExporting(false);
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
      render: (t) => statusBadge(t.payment_gateway_status),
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
      render: (t) => new Date(t.createdAt).toLocaleString(),
      widthClass: "min-w-48",
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => setViewRow(row)}
            title="View details"
          >
            View
          </button>
          <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => {
              setNotesModal({ id: row.id, txnType: row.transactionType });
            }}
          />
        </div>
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
      <div className="flex flex-col md:flex-row gap-2 items-stretch md:items-center flex-wrap">
        {/* Transaction status: undefined=All, 0=Pending, 2=Failed, 3=Completed, etc */}
        <StatusSelect
          value={filters.status}
          onChange={(v) => setPatch({ status: v, page: 1 })}
          options={statusSelectOptions}
        />

        {/* Transaction Type: Airtime and Electricity */}
        <StatusSelect
          value={filters.type}
          onChange={(v) => setPatch({ type: v, page: 1 })}
          options={typeOptions}
        />
        <div>
          {/* Start Date Picker */}
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setPatch({ startDate: e.target.value, page: 1 })}
            className="p-2 border rounded-md text-[14px] me-2"
          />

          {/* End Date Picker */}
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setPatch({ endDate: e.target.value, page: 1 })}
            className="p-2 border rounded-md text-[14px]"
          />
          <button
            onClick={handleExportToExcel}
            disabled={exporting || rows.length === 0}
            className="p-2 px-4 ml-2 bg-[#5B2E91] text-white rounded-lg hover:bg-[#4A2379] transition-colors disabled:opacity-50 cursor-pointer text-sm font-medium"
            title="Export to Excel"
          >
            {exporting ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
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
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  ></path>
                </svg>
                Exporting...
              </>
            ) : (
              
                "Export"
              
            )}
          </button>
        </div>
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
      console.log(err);
    }
  };

  return (
    <>
      <DashboardListing<Transaction>
        title="User Transactions"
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

      {notes && (
        <UpdateNotes
          notes={notes}
          onUpdate={(data: any) => handleUpdate(data)}
          onCancel={() => setNotes(null)}
        />
      )}

      {viewRow && token && (
        <ViewTxnModal row={viewRow} token={token} onClose={() => setViewRow(null)} />
      )}

      {notesModal && token && (
        <NotesTrailModal
          open={true}
          token={token}
          transactionId={notesModal.id}
          transactionType={mapTxnTypeForNotes(notesModal.txnType)}
          onClose={() => setNotesModal(null)}
          onNoteAdded={fetchList}
          title="Notes Trail"
          widthClass="max-w-2xl"
          heightClass="h-[80%]"
          closeOnOverlay={true}
        />
      )}
    </>
  );
}

/* ---------------- ViewTxnModal ---------------- */

function ViewTxnModal({
  row,
  token,
  onClose,
}: {
  row: Transaction;
  token: string;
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

  const [notesList, setNotesList] = useState<TransactionNote[]>([]);
  const [notesLoading, setNotesLoading] = useState<boolean>(false);
  const [notesError, setNotesError] = useState<string>("");

  // Fetch all notes for this transaction when modal opens
  useEffect(() => {
    if (!token || !row?.id) return;

    const fetchNotes = async () => {
      try {
        setNotesLoading(true);
        setNotesError("");

        const txnTypeForNotes = mapTxnTypeForNotes(row.transactionType);

        // Treat as any and handle both possible shapes
        const res: any = await fetchTransactionNotes(token, {
          transactionId: row.id,
          transactionType: txnTypeForNotes,
        });

        // If it's the wrapped shape { error, message, responseData: { notes } }
        let apiNotes: TransactionNote[] =
          (res as FetchTransactionNotesResponse)?.responseData?.notes || [];

        // Or if the helper actually returns TransactionNote[]
        if (!apiNotes.length && Array.isArray(res)) {
          apiNotes = res as TransactionNote[];
        }

        setNotesList(apiNotes);
      } catch (err) {
        console.error("Failed to fetch transaction notes", err);
        setNotesError("Unable to load notes.");
      } finally {
        setNotesLoading(false);
      }
    };

    fetchNotes();
  }, [token, row]);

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
    <div className="fixed inset-0 z-9999 flex items-center justify-center">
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
              value={
                row.updatedAt ? new Date(row.updatedAt).toLocaleString() : "—"
              }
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
                typeof row.webHookStatus === "number"
                  ? row.webHookStatus
                  : "—"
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

            {/* Notes Section (shows all notes from fetchTransactionNotes) */}
            <div className="md:col-span-2 mt-2 border-t pt-2">
              <h3 className="font-medium mb-2">Notes</h3>

              {notesLoading && (
                <p className="text-sm text-gray-500">Loading notes...</p>
              )}

              {notesError && (
                <p className="text-sm text-red-600">{notesError}</p>
              )}

              {!notesLoading && !notesError && notesList.length === 0 && (
                <p className="text-sm text-gray-500">No notes found.</p>
              )}

              {!notesLoading && notesList.length > 0 && (
                <ul className="space-y-2 max-h-48 overflow-y-auto">
                  {notesList.map((n) => (
                    <li
                      key={n.id}
                      className="rounded border p-2 text-sm bg-gray-50"
                    >
                      <div className="flex justify-between mb-1">
                        <span className="font-medium">
                          {n.addedByUsername || n.addedByUserId}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-gray-700">
                        {n.note}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Payment Gateway Logs Section */}
            {(row as any)?.paymentGatewayLogs && 
             Array.isArray((row as any).paymentGatewayLogs) && 
             (row as any).paymentGatewayLogs.length > 0 && (
              <PaymentGatewayLogsSection logs={(row as any).paymentGatewayLogs} />
            )}

              {(row as any)?.FullfilmentLog &&
                (row as any)?.FullfilmentLog.length > 0 && (
                  <FullfilmentLogsSection logs={(row as any)?.FullfilmentLog} />
              )}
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

/* ---------------- Field helper ---------------- */

function Field({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium">{value ?? "—"}</span>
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
    <div className="md:col-span-2 mt-4 border-t pt-4">
      <h3 className="text-lg font-semibold text-[#6634B1] mb-3">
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

interface FullfilmentLogsSectionProps {
  logs: FullfilmentLog[];
}

function FullfilmentLogsSection({ logs }: FullfilmentLogsSectionProps) {
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

  const toggleLog = (index: number) => {
    setExpandedLogs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const formatJSON = (jsonString: string) => {
    if (!jsonString) return 'N/A';
    try {
      const parsed = JSON.parse(jsonString);
      console.log("parsed", parsed);
      
      return JSON.stringify(parsed, null, 2);
    } catch {
      try {
        const unescaped = jsonString.replace(/\\"/g, '"').replace(/\\n/g, '\n');
        const parsed = JSON.parse(unescaped);
        return JSON.stringify(parsed, null, 2);
      } catch {
        return jsonString;
      }
    }
  };

  const isSuccessStatus = (statusCode: number) => {
    return statusCode >= 200 && statusCode < 300;
  };

  return (
    <div className="md:col-span-2 mt-4 border-t pt-4">
      <h3 className="text-[16px] font-semibold text-[#6634B1] mb-3">
        Fullfilment Logs ({logs.length})
      </h3>
      <div className="space-y-3">
        {logs.map((log, index) => {
          const isExpanded = expandedLogs.has(index);
          const isSuccess = isSuccessStatus(log.status_code);

          return (
            <div
              key={index}
              className={`border rounded-lg overflow-hidden transition-all ${
                isSuccess
                  ? 'border-green-200 bg-green-50/50'
                  : 'border-red-200 bg-red-50/50'
              }`}
            >
              {/* Log Header */}
              <button
                onClick={() => toggleLog(index)}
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
                      <span
                        className={`text-sm font-semibold ${
                          isSuccess ? 'text-green-700' : 'text-red-700'
                        }`}
                      >
                        {isSuccess ? 'Success' : 'Failed'}
                      </span>
                      <span className="text-xs text-gray-500">
                        Status: {log.status_code}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 truncate mt-1">
                      {log.fullfilment_partner_name || log.endpoint}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 break-all">
                      Txn: {log.txnno} • Type: {log.txntype} • User: {log.userid}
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
                    <p className="text-xs font-semibold text-gray-700 mb-1">
                      Endpoint:
                    </p>
                    <p className="text-xs text-gray-600 break-all bg-gray-50 p-2 rounded">
                      {log.endpoint}
                    </p>
                  </div>

                  {/* Request Payload */}
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-1">
                      Request Payload:
                    </p>
                    <pre className="text-xs text-gray-600 bg-gray-50 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto">
                      {formatJSON(log.request_payload)}
                    </pre>
                  </div>

                  {/* Response Payload */}
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-1">
                      Response Payload:
                    </p>
                    <pre
                      className={`text-xs p-3 rounded overflow-x-auto max-h-60 overflow-y-auto ${
                        isSuccess
                          ? 'bg-green-50 text-green-900'
                          : 'bg-red-50 text-red-900'
                      }`}
                    >
                      {formatJSON(log.response_payload)}
                    </pre>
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