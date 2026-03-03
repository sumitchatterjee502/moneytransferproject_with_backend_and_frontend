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
} from "../../../../../lib/api/admin/transaction";
import DashboardListing, { Column } from "../../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../../user-listing/_section/SearchBox";
//import UpdateNotes from "./UpdateNotes";
import { PencilSquareIcon, EyeIcon } from "@heroicons/react/24/outline"; // 👈 add EyeIcon
import { useSearchParams } from "next/navigation";
// ... (types unchanged)
type SendMoneyFilters = Omit<TransactionFilters, 'status'> & {
  status?: SendMoneyTransaction['status']; // string union
};
const PartnerSendMoneyContainer = () => {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;
  const searchParams = useSearchParams();
  const partnerName = searchParams.get("partnerName");
  // Table data
  const [rows, setRows] = useState<SendMoneyTransaction[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [notes, setNotes] = useState<string | null>(null);
  const [txnId, setTxnId] = useState<string>("");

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
  
  function formatStatus(s?: string | null) {
    if (!s) return "—";
    const key = s as RawStatus;
    return STATUS_LABELS[key] ?? s; // fallback to raw if unknown
  }
  // 👇 new: view modal state
  const [viewRow, setViewRow] = useState<SendMoneyTransaction | null>(null);

  const [filters, setFilters] = useState<SendMoneyFilters>({
    page: 1,
    limit: 10,
    startDate: "",
    endDate: "",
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
          {formatStatus(t.status)}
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
            className="px-3 py-1 rounded-lg border text-sm bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => setViewRow(row)}
            title="View details"
          >
            {/* <EyeIcon className="w-5 h-5" /> */}
            {/* <span className="text-sm"> */}
            View
            {/* </span> */}
          </button>

          {/* Edit Notes */}
          {/* <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => {
              setNotes(row.notes ? row.notes : " ");
              setTxnId(row.txnId);
            }}
            title="Edit notes"
          /> */}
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
          value={filters.status ?? ''}
          onChange={(e) =>
            setPatch({
              status: (e.target.value || undefined) as SendMoneyTransaction['status'] | undefined,
              page: 1,
            })
          }
          className="p-2 border rounded-md text-[14px]"
        >
          <option value="">All</option>
          {/* <option value="INITIATED">Initiated</option> */}
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="FAILED_PAYMENT">Failed Payment</option>
          <option value="PAYMENT_CONFIRMED">Payment Confirmed</option>
          <option value="REFUND_REQUESTED">Refund Requested</option>
          <option value="REFUND_INITIATED">Refund Initiated</option>
          <option value="REFUND_APPROVED">Refund Approved</option>
          <option value="REFUNDED">Refunded</option>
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
         title={partnerName ? `${partnerName}'s Money Transactions` : `Send Money Transactions`}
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
        <ViewTxnModal row={viewRow} onClose={() => setViewRow(null)} />
      )}
    </>
  );
};

export default PartnerSendMoneyContainer;

/* ---------------- View Modal (simple, no portal) ---------------- */
function ViewTxnModal({
  row,
  onClose,
}: {
  row: SendMoneyTransaction;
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
            <Field label="Created At" value={new Date(row.createdAt).toLocaleString()} />
            <Field label="Updated At" value={new Date(row.updatedAt).toLocaleString()} />

            <Field label="Send Amount" value={`${row.sendAmountCurrency} ${Number(row.sendAmount).toFixed(2)}`} />
            <Field label="Received Amount" value={`${row.receivedAmountCurrency} ${Number(row.receivedAmount).toFixed(2)}`} />
            <Field label="Fee" value={Number(row.fee).toFixed(2)} />
            <Field label="Exchange Rate" value={Number(row.exchangeRate).toFixed(2)} />
            <Field label="Total Payable" value={`${row.sendAmountCurrency} ${Number(row.totalPayable).toFixed(2)}`} />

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
                <Field label="Name" value={`${row.recipient?.firstName} ${row.recipient?.lastName}`} />
                <Field label="Mobile" value={row.recipient?.mobile} />
                <Field label="City" value={row.recipient?.city} />
              </div>
            </div>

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
