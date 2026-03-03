// src/app/(admin)/admin/failed-top-ups/_section/FailedElectricityContainer.tsx
"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { Column } from "../../user-listing/_section/DashboardListing";
import {
  getFailedElectricityTransactions,
  updateAirtimeElectricityStatus,
  type FailedElectricityTxn,
  type UpdateStatusPayload,
} from "@/lib/api/admin/failedTopUps";
import CustomAlert from "../../../../component/common/CustomAlert";

type Row = FailedElectricityTxn;
type AdminStatus = UpdateStatusPayload["newStatus"]; // "SUCCESS" | "CANCELLED" | ...

function formatAmount(curr: string, amt: string) {
  const n = Number(amt);
  if (Number.isNaN(n)) return `${curr} ${amt}`;
  return `${curr} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
const fmtDate = (iso: string) => new Date(iso).toLocaleString();

const FailedElectricityContainer: React.FC = () => {
  const { data: session, status } = useSession();
  const token =
    (session as any)?.user?.token ||
    (session as any)?.accessToken ||
    (session as any)?.access_token;

  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // filters
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // --- CustomAlert state ---
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState<string>("Alert");
  const [alertMessage, setAlertMessage] = useState<string>("");
  const [alertConfirmText, setAlertConfirmText] = useState<string>("OK");
  const [alertCancelText, setAlertCancelText] = useState<string>("Cancel");
  const [alertDuration, setAlertDuration] = useState<number | undefined>(undefined);
  const [onAlertConfirm, setOnAlertConfirm] = useState<(() => void) | undefined>(undefined);

  const openInfo = useCallback((msg: string, title = "Info") => {
    setAlertTitle(title);
    setAlertMessage(msg);
    setAlertConfirmText("OK");
    setAlertCancelText("Cancel");
    setOnAlertConfirm(undefined);
    setAlertDuration(2500); // auto close
    setAlertOpen(true);
  }, []);

  const openError = useCallback((msg: string) => {
    setAlertTitle("Error");
    setAlertMessage(msg);
    setAlertConfirmText("OK");
    setAlertCancelText("Cancel");
    setOnAlertConfirm(undefined);
    setAlertDuration(undefined); // require user close
    setAlertOpen(true);
  }, []);

  const openConfirm = useCallback(
    (msg: string, onConfirm: () => void, confirmText = "Yes, Update") => {
      setAlertTitle("Please Confirm");
      setAlertMessage(msg);
      setAlertConfirmText(confirmText);
      setAlertCancelText("Cancel");
      setOnAlertConfirm(() => onConfirm);
      setAlertDuration(undefined);
      setAlertOpen(true);
    },
    []
  );

  // fetch
  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await getFailedElectricityTransactions({
        token,
        page,
        limit,
        keyword,
        startDate,
        endDate,
      });
      setRows(resp.responseData.transactions ?? []);
      setTotal(resp.responseData.total ?? resp.responseData.transactions.length);
    } catch (e: any) {
      const msg = e?.message || "Failed to load failed electricity transactions";
      setError(msg);
      openError(msg);
    } finally {
      setLoading(false);
    }
  }, [token, page, limit, keyword, startDate, endDate, openError]);

  useEffect(() => {
    if (status === "authenticated") fetchList();
  }, [status, fetchList]);

  async function doUpdateStatus(row: Row, newStatus: AdminStatus) {
    if (!token) return;
    try {
      setActionLoadingId(row.id);
      await updateAirtimeElectricityStatus({
        token,
        payload: {
          transactionId: row.id,
          newStatus,
          note: `Updated from FailedElectricityContainer`,
        },
      });
      await fetchList();
      openInfo(
        `Status set to ${newStatus} for ${row.transactionRef || `ID ${row.id}`}.`,
        "Updated"
      );
    } catch (e: any) {
      openError(e?.message ?? "Failed to update status");
    } finally {
      setActionLoadingId(null);
    }
  }

  function handleUpdateStatus(row: Row, newStatus: AdminStatus) {
    openConfirm(
      `Set status to ${newStatus} for reference ${row.transactionRef || `ID ${row.id}`}?`,
      () => doUpdateStatus(row, newStatus)
    );
  }

  const columns: Column<Row>[] = useMemo(
    () => [
      { header: "REF", key: "transactionRef", widthClass: "w-40" },
      { header: "MNO", key: "mno", widthClass: "w-28" },
      { header: "METER", key: "meterNumber", widthClass: "w-44" },
      { header: "MOBILE", key: "mobile", widthClass: "w-40" },
      { header: "COUNTRY", key: "countryCode", widthClass: "w-20" },
      {
        header: "AMOUNT",
        key: "amount",
        className: "text-right",
        widthClass: "w-28 text-right",
        render: (r) => <span className="tabular-nums">{formatAmount(r.currency, r.amount)}</span>,
      },
      {
        header: "STATUS",
        key: "transactionStatus",
        widthClass: "w-28",
        render: (r) => (
          <span className="px-2 py-1 rounded bg-red-50 text-red-700 text-xs font-medium whitespace-nowrap">
            {r.transactionDescription || "Failed"}
          </span>
        ),
      },
      {
        header: "CREATED AT",
        key: "createdAt",
        widthClass: "w-48",
        render: (r) => <span className="whitespace-nowrap">{fmtDate(r.createdAt)}</span>,
      },
    ],
    []
  );

  // if (status === "loading") return <div className="p-6">Checking session…</div>;
  // if (status === "unauthenticated") return <div className="p-6">No session. Please log in.</div>;

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <div className="flex gap-2">
        <input
          className="border rounded-lg px-3 py-2"
          placeholder="Search here"
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setKeyword(keywordInput.trim());
              setPage(1);
            }
          }}
        />
        <button
          className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
          onClick={() => {
            setKeyword(keywordInput.trim());
            setPage(1);
          }}
        >
          Search
        </button>
      </div>

      <input
        type="date"
        className="border rounded-lg px-3 py-2"
        value={startDate}
        onChange={(e) => {
          setStartDate(e.target.value || "");
          setPage(1);
        }}
      />
      <input
        type="date"
        className="border rounded-lg px-3 py-2"
        value={endDate}
        onChange={(e) => {
          setEndDate(e.target.value || "");
          setPage(1);
        }}
      />
    </div>
  );

  const rowActions = (r: Row) => (
    <div className="flex items-center gap-2">
      <select
        className="border rounded px-2 py-1 cursor-pointer"
        defaultValue=""
        onChange={(e) => {
          const raw = e.target.value as "" | AdminStatus;
          if (!raw) return;
          handleUpdateStatus(r, raw);
          e.currentTarget.value = ""; // reset
        }}
        disabled={actionLoadingId === r.id}
      >
        <option value="">Set status…</option>
        <option value="SUCCESS">SUCCESS</option>
        <option value="CANCELLED">CANCELLED</option>
        {/* future:
        <option value="PENDING">PENDING</option>
        <option value="REFUND">REFUND</option>
        <option value="COMPLETED">COMPLETED</option>
        */}
      </select>
      {actionLoadingId === r.id ? (
        <span className="text-xs text-[#5B2E91]">Updating…</span>
      ) : null}
    </div>
  );

  return (
    <>
      <DashboardListing<Row>
        id="failed-electricity-table"
        title="Failed Electricity Transactions"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading}
        emptyMessage={error || "No failed transactions"}
        onPageChange={(p) => setPage(p)}
        onLimitChange={(l) => {
          setLimit(l);
          setPage(1);
        }}
        toolbar={toolbar}
        actionsHeader="Actions"
        rowActions={rowActions}
      />

      {/* CustomAlert */}
      <CustomAlert
        open={alertOpen}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertOpen(false)}
        onConfirm={onAlertConfirm}
        confirmText={alertConfirmText}
        cancelText={alertCancelText}
        duration={onAlertConfirm ? undefined : alertDuration}
        closeOnOverlay
        closeOnEsc
      />
    </>
  );
};

export default FailedElectricityContainer;
