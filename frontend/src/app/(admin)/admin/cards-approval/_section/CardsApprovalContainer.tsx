// src/app/(admin)/admin/cards-approval/_section/CardsApprovalContainer.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { type Column } from "../../user-listing/_section/DashboardListing";

import {
  fetchFirstCardPayments,
  approveFirstCardPayment,
  declineFirstCardPayment,
  type FirstCardPayment,
  type FirstCardPaymentsListResponse,
  type FirstCardPaymentsFilters,
  parseAmount,
} from "@/lib/api/admin/cardsApproval";

function fmtMoney(n: number, currency?: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "GBP",
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency || ""} ${n.toFixed(2)}`.trim();
  }
}

function fmtDate(iso?: string | null) {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
}

// ✅ Status filter options as requested
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "DECLINED", label: "Declined" },
];

// Field component for displaying label-value pairs
function Field({
  label,
  value,
}: {
  label: string;
  value?: string | number | React.ReactNode | null;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-gray-500">{label}</span>
      <div className="font-medium">{value ?? "-"}</div>
    </div>
  );
}

// View Details Modal Component
function ViewDetailsModal({
  row,
  onClose,
}: {
  row: FirstCardPayment;
  onClose: () => void;
}) {
  // Lock scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const txnTypeLabel =
    row.txnType === "1"
      ? "Airtime"
      : row.txnType === "2"
        ? "Electricity"
        : row.txnType === "3"
          ? "Send Money"
          : row.txnType ?? "N/A";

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

          <h2 className="text-xl font-semibold mb-4">Card Payment Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <Field label="Payment ID" value={row.id} />
            <Field label="User ID" value={row.userId} />
            <Field label="Name on Card" value={row.name_on_card} />
            <Field label="Card Brand" value={row.cardBrand ?? "-"} />
            <Field
              label="Card Number"
              value={`**** **** **** ${String(row.card_number).slice(-4)}`}
            />
            <Field
              label="Card Expiry"
              value={`${String(row.cardExpiryMonth).padStart(2, "0")}/${String(row.cardExpiryYear).slice(-2)}`}
            />
            <Field label="Card Fingerprint" value={row.cardFingerprint ?? "-"} />
            <Field label="Transaction Type" value={txnTypeLabel} />
            <Field label="Transaction ID" value={row.txnId ?? "-"} />
            <Field
              label="Amount"
              value={fmtMoney(parseAmount(row), row.currency)}
            />
            <Field label="Currency" value={row.currency} />
            <Field
              label="Status"
              value={
                <span
                  className={
                    "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold " +
                    (row.status === "APPROVED"
                      ? "bg-green-100 text-green-700"
                      : row.status === "DECLINED"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-800")
                  }
                >
                  {row.status}
                </span>
              }
            />
            <Field label="Maker User ID" value={row.makerUserId ?? "-"} />
            <Field label="Checker User ID" value={row.checkerUserId ?? "-"} />
            <Field label="Decision Reason" value={row.decisionReason ?? "-"} />
            <Field
              label="Decided At"
              value={row.decidedAt ? fmtDate(row.decidedAt) : "-"}
            />
            <Field label="Created At" value={fmtDate(row.createdAt)} />
            <Field label="Updated At" value={fmtDate(row.updatedAt)} />
          </div>
        </div>
      </div>
    </div>
  );
}

const CardsApprovalContainer: React.FC = () => {
  const { data: session } = useSession();

  // table state
  const [rows, setRows] = useState<FirstCardPayment[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);
  const [loading, setLoading] = useState<boolean>(true);

  // filters (toolbar)
  const [keyword, setKeyword] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  // action state
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [declineOpen, setDeclineOpen] = useState<boolean>(false);
  const [declineRow, setDeclineRow] = useState<FirstCardPayment | null>(null);
  const [declineReason, setDeclineReason] = useState<string>("");
  const [viewDetailsOpen, setViewDetailsOpen] = useState<boolean>(false);
  const [viewDetailsRow, setViewDetailsRow] = useState<FirstCardPayment | null>(null);

  // use userId from session for checkerUserId
  const checkerUserId = (session?.user as any)?.userId as string | undefined;
  const bearer = (session?.user as any)?.token as string | undefined;

  const load = useCallback(
    async (overrides?: Partial<FirstCardPaymentsFilters>) => {
      if (!bearer) return;
      setLoading(true);
      try {
        const data: FirstCardPaymentsListResponse = await fetchFirstCardPayments(
          {
            page,
            limit,
            keyword: keyword.trim() || undefined, // ✅ keyword maps to payload
            status: status || undefined,          // ✅ status maps to payload
            ...(overrides ?? {}),
          },
          bearer
        );
        setRows(data.list || []);
        setTotal(data.total ?? 0);
      } catch (e) {
        console.error("Failed to load first-card-payments:", e);
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [bearer, page, limit, keyword, status]
  );

  useEffect(() => {
    load();
  }, [load]);

  const onPageChange = (p: number) => setPage(p);
  const onLimitChange = (l: number) => {
    setLimit(l);
    setPage(1);
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    load({ page: 1 });
  };

  // Approve handler
  const handleApprove = async (row: FirstCardPayment) => {
    if (!bearer) return;
    if (!checkerUserId) {
      alert("Missing checkerUserId in session.");
      return;
    }
    setActionLoadingId(row.id);
    const res = await approveFirstCardPayment(
      {
        id: row.id,
        checkerUserId,
        decisionReason: null, // or "APPROVED" if backend expects a text
        txnType: String(row.txnType ?? ""),
        txnId: String(row.txnId ?? ""),
      },
      bearer
    );
    
    setActionLoadingId(null);
    if (!res.success) {
      alert(res.message || "Failed to approve.");
      return;
    }
    await load();
  };

  // Decline handlers
  const openDecline = (row: FirstCardPayment) => {
    setDeclineRow(row);
    setDeclineReason("");
    setDeclineOpen(true);
  };

  const submitDecline = async () => {
    if (!declineRow || !bearer) return;
    if (!declineReason.trim()) {
      alert("Please provide a decline reason.");
      return;
    }
    if (!checkerUserId) {
      alert("Missing checkerUserId in session.");
      return;
    }
    setActionLoadingId(declineRow.id);
    const res = await declineFirstCardPayment(
      declineRow.id,
      checkerUserId,
      declineReason.trim(),
      bearer
    );
    setActionLoadingId(null);
    setDeclineOpen(false);
    setDeclineRow(null);
    setDeclineReason("");
    if (!res.success) {
      alert(res.message || "Failed to decline.");
      return;
    }
    await load();
  };

  const columns: Column<FirstCardPayment>[] = useMemo(
    () => [
      { key: "id", header: "ID", widthClass: "w-20", render: (r) => r.userId.toString() },
      {
        key: "userId",
        header: "User",
        render: (r) => (
          <div className="max-w-56 truncate" title={r.userId}>
            {r.name_on_card}
          </div>
        ),
      },
      { key: "cardBrand", header: "Brand", widthClass: "w-28" },
      { key: "card_number", header: "Last 4", widthClass: "w-24",
        render: (r) => (
          <span>
            {String(r.card_number).slice(-4)}
          </span>
        ),
       },
      { key: "txnType", header: "Transaction Type", widthClass: "w-24",
        render: (r) => (
          <span>
            {r.txnType === "1" ? "Airtime" : r.txnType === "2" ? "Electricity" : "Send Money"}
          </span>
        ),
       },
      {
        key: "cardExpiryMonth",
        header: "Expiry",
        widthClass: "w-28",
        render: (r) =>
          `${String(r.cardExpiryMonth).padStart(2, "0")}/${String(r.cardExpiryYear).slice(-2)}`,
      },
      {
        key: "amount",
        header: "Amount",
        widthClass: "w-36",
        render: (r) => fmtMoney(parseAmount(r), r.currency),
        className: "font-medium",
      },
      { key: "currency", header: "Currency", widthClass: "w-20" },
      {
        key: "status",
        header: "Status",
        widthClass: "w-32",
        render: (r) => (
          <span
            className={
              "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold " +
              (r.status === "APPROVED"
                ? "bg-green-100 text-green-700"
                : r.status === "DECLINED"
                ? "bg-red-100 text-red-700"
                : "bg-yellow-100 text-yellow-800")
            }
          >
            {r.status}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        widthClass: "w-48",
        render: (r) => fmtDate(r.createdAt),
      },
    ],
    []
  );

  // ✅ Toolbar with keyword search + status filter
  const toolbar = (
    <form className="flex flex-wrap gap-2" onSubmit={onSearchSubmit}>
      <input
        className="border rounded-lg px-3 py-2 w-56"
        placeholder="Search keyword…"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
      />
      <select
        className="border rounded-lg px-3 py-2"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1); // effect will reload due to deps
        }}
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:opacity-95"
      >
        Apply
      </button>
      <button
        type="button"
        className="px-3 py-2 rounded-lg border"
        onClick={() => {
          setKeyword("");
          setStatus("");
          setPage(1);
          load({ keyword: undefined, status: undefined, page: 1 });
        }}
      >
        Reset
      </button>
    </form>
  );

  return (
    <>
      <DashboardListing<FirstCardPayment>
        id="cards-approval-table"
        title="Card Payments (First-Card)"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading}
        onPageChange={(p) => {
          setPage(p);
          load({ page: p });
        }}
        onLimitChange={(l) => {
          onLimitChange(l);
        }}
        toolbar={toolbar}
        emptyMessage="No card payments found."
        actionsHeader="Actions"
        rowActions={(row) => {
          const disabled = row.status !== "PENDING" || actionLoadingId === row.id;
          return (
            <div className="flex gap-2">
              <button
                className="px-3 py-2 rounded-lg bg-blue-600 text-white hover:opacity-90"
                onClick={() => {
                  setViewDetailsRow(row);
                  setViewDetailsOpen(true);
                }}
              >
                View Details
              </button>
              <button
                className="px-3 py-2 rounded-lg bg-green-600 text-white disabled:opacity-50"
                disabled={disabled}
                onClick={() => handleApprove(row)}
              >
                {actionLoadingId === row.id ? "Approving…" : "Approve"}
              </button>
              <button
                className="px-3 py-2 rounded-lg bg-red-600 text-white disabled:opacity-50"
                disabled={disabled}
                onClick={() => openDecline(row)}
              >
                {actionLoadingId === row.id ? "Processing…" : "Decline"}
              </button>
            </div>
          );
        }}
      />

      {/* View Details modal */}
      {viewDetailsOpen && viewDetailsRow ? (
        <ViewDetailsModal
          row={viewDetailsRow}
          onClose={() => {
            setViewDetailsOpen(false);
            setViewDetailsRow(null);
          }}
        />
      ) : null}

      {/* Decline modal */}
      {declineOpen && declineRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-5">
            <h3 className="text-lg font-semibold mb-2">Decline Payment</h3>
            <p className="text-sm text-gray-600 mb-4">
              Provide a reason for declining card payment <b>{declineRow.userId}</b>.
            </p>
            <textarea
              className="w-full border rounded-lg p-3 min-h-28"
              placeholder="Enter decline reason…"
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="px-4 py-2 rounded-lg border"
                onClick={() => {
                  setDeclineOpen(false);
                  setDeclineRow(null);
                  setDeclineReason("");
                }}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-red-600 text-white"
                onClick={submitDecline}
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default CardsApprovalContainer;
