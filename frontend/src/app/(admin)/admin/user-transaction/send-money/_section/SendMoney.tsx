// src/app/(admin)/admin/send-money/_section/SendMoney.tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  fetchSendMoney,
  TransactionFilters,
  sendMoneyUpdateNotes,
  type SendMoneyTransaction,
  statusOptions,
  type StatusOption,
  fetchTransactionNotes,         
  type TransactionNote,  
} from "../../../../../../lib/api/admin/transaction";
import DashboardListing, { Column } from "../../../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../../../user-listing/_section/SearchBox";
import UpdateNotes from "./UpdateNotes";
import { PencilSquareIcon, EyeIcon } from "@heroicons/react/24/outline"; // 👈 add EyeIcon
import dynamic from "next/dynamic";
import { TransactionStatus } from "@/utils/transactionStatus";
import { statusSelectOptions } from "@/utils/statusSelect";
import { exportToExcel, type ExportColumn } from "@/utils/exportToExcel";
import { toast } from "react-hot-toast";

type SendMoneyFilters = Omit<TransactionFilters, "status"> & {
  status?: number; 
};
const NotesTrailModal = dynamic(() => import("@/app/(admin)/admin/user-listing/_section/NotesTrailModal"), {
  ssr: false,
});
const SendMoney = () => {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;

  // Table data
  const [rows, setRows] = useState<SendMoneyTransaction[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [notes, setNotes] = useState<string | null>(null);
  const [txnId, setTxnId] = useState<string>("");
  const [notesTxnId, setNotesTxnId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const STATUS_LABELS = {
    INITIATED: "Initiated",
    PENDING_PAYMENT: "Pending Payment",
    PAYMENT_CONFIRMED: "Payment Confirmed",
    FAILED_PAYMENT: "Failed Payment",
    REFUND_REQUESTED: "Refund Requested",
    REFUND_INITIATED: "Refund Initiated",
    REFUND_APPROVED: "Refund Approved",
    REFUNDED: "Refunded",
  } as const;

  type RawStatus = keyof typeof STATUS_LABELS;
  function statusClass(s?: string | null) {
    switch (s) {
      case "INITIATED": return "bg-gray-100 text-gray-700";
      case "PENDING_PAYMENT": return "bg-amber-100 text-amber-700";
      case "PAYMENT_CONFIRMED": return "bg-emerald-100 text-emerald-700";
      case "FAILED_PAYMENT": return "bg-red-100 text-red-700";
      case "REFUND_REQUESTED": return "bg-sky-100 text-sky-700";
      case "REFUND_INITIATED": return "bg-blue-100 text-blue-700";
      case "REFUND_APPROVED": return "bg-violet-100 text-violet-700";
      case "REFUNDED": return "bg-teal-100 text-teal-700";
      default: return "bg-gray-100 text-gray-700";
    }
  }

  function formatStatus(s?: keyof typeof TransactionStatus | null) {
    //if (!s) return "—";
    return TransactionStatus[s as keyof typeof TransactionStatus] ?? "N/A"; // fallback to raw if unknown
  }
  // 👇 new: view modal state
  const [viewRow, setViewRow] = useState<SendMoneyTransaction | null>(null);

  const [filters, setFilters] = useState<SendMoneyFilters>({
    page: 1,
    limit: 10,
    startDate: "",
    endDate: "",
    status: undefined,
  });

  const setPatch = (patch: Partial<SendMoneyFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetchSendMoney(token, { ...filters } as any);
      const items: SendMoneyTransaction[] = res?.responseData?.transactions || [];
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
    newStatus: SendMoneyTransaction["status"] | undefined // 👈 precise type
  ) => {
    if (!newStatus) return; // guard

    const option = statusOptions.find(
      (opt: StatusOption) => opt.value === newStatus
    );
    if (!option) return;

    const payload = { transactionId: id, newStatus: option.label.toUpperCase() };
    try {
      // await statusHandle(session?.user.token as string, payload);
      await fetchList();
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
      const exportFilters: SendMoneyFilters = {
        ...filters,
        page: 1,
        limit: 10000, // Large limit to get all records
      };

      const res = await fetchSendMoney(token, exportFilters as any);
      const allTransactions: SendMoneyTransaction[] = res?.responseData?.transactions || [];

      if (allTransactions.length === 0) {
        toast.error("No transactions found to export");
        setExporting(false);
        return;
      }

      // Define export columns matching the table columns
      const exportColumns: ExportColumn<SendMoneyTransaction>[] = [
        { key: "txnId", header: "Transaction Reference" },
        {
          key: "sendAmount",
          header: "Send Amount",
          accessor: (row) => `${row.sendAmountCurrency} ${Number(row.sendAmount).toFixed(2)}`,
        },
        {
          key: "receivedAmount",
          header: "Received Amount",
          accessor: (row) => `${row.receivedAmountCurrency} ${Number(row.receivedAmount).toFixed(2)}`,
        },
        {
          key: "totalPayable",
          header: "Total Payable",
          accessor: (row) => `${row.sendAmountCurrency} ${Number(row.totalPayable).toFixed(2)}`,
        },
        {
          key: "payment_gateway_status",
          header: "Status",
          accessor: (row) => formatStatus(String(row.payment_gateway_status) as keyof typeof TransactionStatus),
        },
        {
          key: "sender",
          header: "Sender",
          accessor: (row) => row.sender?.username || "Unknown",
        },
        {
          key: "recipient",
          header: "Recipient",
          accessor: (row) => `${row.recipient?.firstName || ""} ${row.recipient?.lastName || ""}`.trim() || "—",
        },
        {
          key: "fee",
          header: "Fee",
          accessor: (row) => Number(row.fee).toFixed(2),
        },
        {
          key: "exchangeRate",
          header: "Exchange Rate",
          accessor: (row) => Number(row.exchangeRate).toFixed(2),
        },
        {
          key: "purposeOfTransfer",
          header: "Purpose of Transfer",
        },
        {
          key: "senderId",
          header: "Sender ID",
        },
        {
          key: "recipientId",
          header: "Recipient ID",
        },
        {
          key: "senderEmail",
          header: "Sender Email",
          accessor: (row) => row.sender?.email || "—",
        },
        {
          key: "senderMobile",
          header: "Sender Mobile",
          accessor: (row) => row.sender?.mobile || "—",
        },
        {
          key: "recipientMobile",
          header: "Recipient Mobile",
          accessor: (row) => row.recipient?.mobile || "—",
        },
        {
          key: "recipientCity",
          header: "Recipient City",
          accessor: (row) => row.recipient?.city || "—",
        },
        {
          key: "createdAt",
          header: "Created At",
          accessor: (row) => new Date(row.createdAt).toLocaleString(),
        },
        {
          key: "updatedAt",
          header: "Updated At",
          accessor: (row) => new Date(row.updatedAt).toLocaleString(),
        },
        {
          key: "notes",
          header: "Notes",
          accessor: (row) => row.notes || "—",
        },
      ];

      // Generate filename with date
      const dateStr = new Date().toISOString().split("T")[0];
      const filename = `send_money_transactions_${dateStr}.xlsx`;

      // Export to Excel
      exportToExcel(allTransactions, exportColumns, filename);
      toast.success(`Exported ${allTransactions.length} send money transactions successfully`);
    } catch (error: any) {
      console.error("Export error:", error);
      toast.error(error?.message || "Failed to export transactions");
    } finally {
      setExporting(false);
    }
  };


  /* ---------------- Columns ---------------- */
  const columns: Column<SendMoneyTransaction>[] = [
    { key: "txnId", header: "Txn Ref" },
    // { key: "senderId", header: "User ID" },
    {
      key: "sendAmount",
      header: "Amount",
      render: (t) => (
        <span>
          {t.sendAmountCurrency} {Number(t.sendAmount).toFixed(2)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        // simple text:
        // <span>{formatStatus(t.status)}</span>

        // or chip-styled:
        <span className={`px-2 py-1 rounded text-xs font-medium`}>
          {formatStatus(String(t.payment_gateway_status) as keyof typeof TransactionStatus)}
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
    //{ key: "sendAmountCurrency", header: "Send Amount Currency", render: (t) => <span>{t.sendAmountCurrency}</span> },
    //{ key: "receivedAmountCurrency", header: "Received Amount Currency", render: (t) => <span>{t.receivedAmountCurrency}</span> },
    //{ key: "exchangeRate", header: "Exchange Rate", render: (t) => <span>{Number(t.exchangeRate).toFixed(2)}</span> },
    // { key: "fee", header: "Fee", render: (t) => <span>{Number(t.fee).toFixed(2)}</span> },
    {
      key: "totalPayable",
      header: "Total Payable",
      render: (t) => (
        <span>
          {t.sendAmountCurrency} {Number(t.totalPayable).toFixed(2)}
        </span>
      ),
    },
    { key: "sender", header: "Sender", render: (row) => <span>{row.sender?.username || "Unknown"}</span> },
    { key: "recipient", header: "Recipient", render: (row) => <span>{`${row.recipient?.firstName} ${row.recipient?.lastName}`}</span> },
    //{ key: "notes", header: "Notes", render: (row) => <span>{row.notes ? row.notes : ""}</span> },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <div className="flex items-center gap-3">
          {/* View Button */}
          <button
            type="button"
            className="px-3 py-1 rounded-lg  border text-sm bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => setViewRow(row)}
            title="View details"
          >
            {/* <EyeIcon className="w-5 h-5" /> */}
            {/* <span className="text-sm"> */}
            View
            {/* </span> */}
          </button>

          {/* Edit Notes */}
          <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => setNotesTxnId(row.txnId)}
            title="Edit notes"
          />
        </div>
      ),
    },
  ];
  const [searchText, setSearchText] = useState("");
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
        <select
          value={filters.status ?? ""}
          onChange={(e) =>
            setPatch({
              status: e.target.value === "" ? undefined : Number(e.target.value),
              page: 1,
            })
          }
          className="p-2 border rounded-md text-[14px]"
        >
          {statusSelectOptions.map((opt) => (
            <option key={String(opt.value)} value={opt.value ?? ""}>
              {opt.label}
            </option>
          ))}
        </select>
        {/* Transaction Type: Airtime and Electricity */}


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
    </>
  );

  const handleUpdate = async (txnId: string, data: string) => {
    if (!token) return;
    const payload = { txnId, notes: data };
    try {
      const res = await sendMoneyUpdateNotes(token, payload);
      console.log(res);
      await fetchList();
      setNotes(null);
      setTxnId("");
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <>
      <DashboardListing<SendMoneyTransaction>
        title="Send Money Transactions"
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        emptyMessage="No send money found"
        toolbar={toolbar}
        onPageChange={(page) => setPatch({ page })}
        onLimitChange={(limit) => setPatch({ limit, page: 1 })}
      />
 {notesTxnId && token && (
        <NotesTrailModal
          open
          token={token}
          transactionId={notesTxnId}            // <-- txnId is a string here
          transactionType="SEND_MONEY"           // <-- tells fetchTransactionNotes which bucket
          onClose={() => setNotesTxnId(null)}
          onNoteAdded={fetchList}
          // 👇 override note submit to use sendMoneyUpdateNotes (txnId + notes)
          addNote={async (tkn, id, note) => {
            await sendMoneyUpdateNotes(tkn, { txnId: String(id), notes: note });
          }}
          title="Send Money – Notes"
          widthClass="max-w-2xl"
          heightClass="h-[80%]"
          closeOnOverlay
        />
      )}
      {/* Notes Modal */}
      {/* {notes && (
        <UpdateNotes
          notes={notes}
          onUpdate={(data: any) => handleUpdate(txnId, data)}
          onCancel={() => setNotes(null)}
        />
      )} */}

      {/* View Modal */}
      {viewRow && (
        <ViewTxnModal row={viewRow}  token={token}  onClose={() => setViewRow(null)} />
      )}
    </>
  );
};

export default SendMoney;

function ViewTxnModal({
  row,
  token,
  onClose,
}: {
  row: SendMoneyTransaction;
  token?: string;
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

  // 🔹 notes trail state
  const [notesTrail, setNotesTrail] = useState<TransactionNote[]>([]);
  const [trailLoading, setTrailLoading] = useState(false);
  const [trailError, setTrailError] = useState<string | null>(null);

  // 🔹 load notes via fetchTransactionNotes
  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    const load = async () => {
      setTrailLoading(true);
      setTrailError(null);
      try {
        const list = await fetchTransactionNotes(token, {
          transactionId: String(row.txnId),
          transactionType: "SEND_MONEY", // 👈 important for this screen
        });
        if (!cancelled) {
          setNotesTrail(list || []);
        }
      } catch (e) {
        console.error("Failed to load notes trail", e);
        if (!cancelled) {
          setTrailError("Failed to load notes trail.");
        }
      } finally {
        if (!cancelled) {
          setTrailLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [token, row.txnId]);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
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
            <Field label="Txn Ref" value={row.txnId} />
            <Field label="Status" value={row.status} />
            <Field label="Purpose" value={row.purposeOfTransfer} />
            <Field
              label="Created At"
              value={new Date(row.createdAt).toLocaleString()}
            />
            <Field
              label="Updated At"
              value={new Date(row.updatedAt).toLocaleString()}
            />

            <Field
              label="Send Amount"
              value={`${row.sendAmountCurrency} ${Number(
                row.sendAmount
              ).toFixed(2)}`}
            />
            <Field
              label="Received Amount"
              value={`${row.receivedAmountCurrency} ${Number(
                row.receivedAmount
              ).toFixed(2)}`}
            />
            <Field label="Fee" value={Number(row.fee).toFixed(2)} />
            <Field
              label="Exchange Rate"
              value={Number(row.exchangeRate).toFixed(2)}
            />
            <Field
              label="Total Payable"
              value={`${row.sendAmountCurrency} ${Number(
                row.totalPayable
              ).toFixed(2)}`}
            />

            <div className="md:col-span-2 mt-2 border-t pt-2">
              <h3 className="font-medium mb-2">Sender</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Field label="User ID" value={row.senderId} />
                <Field label="Username" value={row.sender?.username} />
                <Field label="Email" value={row.sender?.email} />
                <Field label="Mobile" value={row.sender?.mobile} />
              </div>
            </div>

            <div className="md:col-span-2 mt-2 border-t pt-2">
              <h3 className="font-medium mb-2">Recipient</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Field
                  label="Name"
                  value={`${row.recipient?.firstName} ${row.recipient?.lastName}`}
                />
                <Field label="Mobile" value={row.recipient?.mobile} />
                <Field label="City" value={row.recipient?.city} />
              </div>
            </div>

            {/* 🔹 Notes + Notes Trail */}
            <div className="md:col-span-2 mt-2 border-t pt-2">
              <h3 className="font-medium mb-2">Notes</h3>

              {/* existing single notes string from transaction */}
              <div className="rounded border p-2 min-h-[40px] text-gray-700 whitespace-pre-wrap mb-3">
                {row.notes || "—"}
              </div>

              {/* notes trail */}
              <div className="rounded border p-2 max-h-60 overflow-auto bg-gray-50">
                {trailLoading && (
                  <div className="text-sm text-gray-500">Loading notes…</div>
                )}
                {trailError && (
                  <div className="text-sm text-red-600">{trailError}</div>
                )}
                {!trailLoading && !trailError && notesTrail.length === 0 && (
                  <div className="text-sm text-gray-500">No notes yet.</div>
                )}
                {!trailLoading && !trailError && notesTrail.length > 0 && (
                  <div className="space-y-2 text-sm">
                    {notesTrail.map((n) => (
                      <div
                        key={n.id}
                        className="border rounded-md p-2 bg-white"
                      >
                        <div className="whitespace-pre-wrap">{n.note}</div>
                        <div className="mt-1 text-xs text-gray-500 flex flex-wrap gap-1">
                          <span>
                            by {n.addedByUsername} ({n.addedByUserId})
                          </span>
                          <span>•</span>
                          <span>
                            {new Date(n.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
