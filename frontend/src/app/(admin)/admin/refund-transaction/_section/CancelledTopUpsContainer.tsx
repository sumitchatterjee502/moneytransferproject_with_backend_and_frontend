// src/app/(admin)/admin/cancelled-top-ups/_section/CancelledTopUpsContainer.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import DashboardListing, { type Column } from '../../user-listing/_section/DashboardListing';
import {
  getCancelledTransactions,
  requestRefund,
  type CancelledTxn,
  type CancelledResponse,
} from '@/lib/api/admin/cancelledTopups';
import CustomAlert from '../../../../component/common/CustomAlert';

type Row = CancelledTxn;

function fmtAmount(curr: string, amt: string) {
  const n = Number(amt);
  if (Number.isNaN(n)) return `${curr} ${amt}`;
  return `${curr} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
const fmtDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString() : '-';

const txType = (t: number) =>
  t === 1
    ? 'Airtime'
    : t === 2
      ? 'Electricity'
      : t === 3
        ? 'Send Money'
        : String(t);

const txStatus = (s: string | number) => {
  if (s === 6 || s === '6') return 'Cancelled';
  if (s === 'REFUND_REQUESTED') return 'Refund Requested';
  return String(s);
};

export default function CancelledTopUpsContainer() {
  const { data: session } = useSession();
  const token =
    (session as any)?.user?.token ||
    (session as any)?.accessToken ||
    (session as any)?.access_token;

  // table state
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [loading, setLoading] = useState<boolean>(false);

  // filters (default empty → nothing selected)
  const [keyword, setKeyword] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(''); // e.g. "2025-10-01"
  const [endDate, setEndDate] = useState<string>('');     // e.g. "2025-10-31"
  const [typeFilter, setTypeFilter] = useState<string>(''); 

  const TYPE_OPTIONS = [
    { value: '',  label: 'All types' },
    { value: '1', label: 'Airtime' },
    { value: '2', label: 'Electricity' },
    { value: '3', label: 'Send Money' },
  ];
  // refund-in-flight flag
  const [refundLoadingId, setRefundLoadingId] = useState<number | null>(null);

  // confirmation modal state
  const [alertOpen, setAlertOpen] = useState(false);
  const [confirmRow, setConfirmRow] = useState<Row | null>(null);
console.log('confirmRow', confirmRow);

  // simple message popup state (success/warning/error/info)
  const [alertData, setAlertData] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
  } | null>(null);

  const showAlert = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    setAlertData({ type, message });
  };

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res: CancelledResponse = await getCancelledTransactions(token, {
        page,
        limit,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(keyword ? { keyword: keyword.trim() } : {}),
        ...(typeFilter ? { type: Number(typeFilter) } : {}),
      });
      setRows(res.responseData.transactions ?? []);
      setTotal(res.responseData.total ?? 0);
    } catch (e) {
      console.error('Failed to fetch cancelled top-ups', e);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token, page, limit, startDate, endDate, keyword, typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columns: Column<Row>[] = useMemo(
    () => [
      { header: 'Txn Ref', key: 'txnId', widthClass: 'w-40', className: 'font-medium' },
      {
        header: 'Type',
        key: 'transactionType',
        widthClass: 'w-28',
        render: (r) => txType(r.transactionType),
      },
      { header: 'MNO', key: 'mno', widthClass: 'w-36', render: (r) => r.mno ?? '-' },
      {
        header: 'Amount',
        key: 'amount',
        widthClass: 'w-40',
        render: (r) => fmtAmount(r.currency, r.amount),
      },
      {
        header: 'Mobile / Meter',
        key: 'mobile',
        widthClass: 'w-48',
        render: (r) => (r.meterNumber ? `${r.mobile} / ${r.meterNumber}` : r.mobile),
      },
      {
        header: 'Status',
        key: 'status',
        widthClass: 'w-28',
        render: (r) => (
          <span className="text-red-600 font-medium">
            {txStatus(r.status)}
          </span>
        )
      },

      { header: 'Audited By', key: 'cancelledByName', widthClass: 'w-56', render: (r) => r.cancelledByName ?? '-' },
      { header: 'Date & Time', key: 'createdAt', widthClass: 'w-48', render: (r) => fmtDateTime(r.createdAt) },
    ],
    []
  );

  const toolbar = (
    <div className="flex gap-2 items-center">
      <input
        className="border rounded-lg px-3 py-2 min-w-56"
        placeholder="Search by keyword (e.g., air935519)"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            setPage(1);
            fetchData();
          }
        }}
      />
        <select
      className="border rounded-lg px-3 py-2"
      value={typeFilter}
      onChange={(e) => {
        setTypeFilter(e.target.value);
        setPage(1);
      }}
      aria-label="Filter by type"
    >
      {TYPE_OPTIONS.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
      <input
        type="date"
        className="border rounded-lg px-3 py-2"
        value={startDate}
        onChange={(e) => setStartDate(e.target.value)}
        placeholder="Start date"
      />
      <input
        type="date"
        className="border rounded-lg px-3 py-2"
        value={endDate}
        onChange={(e) => setEndDate(e.target.value)}
        placeholder="End date"
      />
      <button
        className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white"
        onClick={() => {
          setPage(1);
          fetchData();
        }}
      >
        Apply
      </button>
      <button
        className="px-4 py-2 rounded-lg border"
        onClick={() => {
          setKeyword('');
          setStartDate('');
          setEndDate('');
          setTypeFilter('');  
          setPage(1);
          fetchData();
        }}
      >
        Clear
      </button>
    </div>
  );

  // open confirmation modal from row button
  const rowActions = (r: Row) => {
    const isRowLoading = refundLoadingId === r.id;
    return (
      <div className="flex gap-2">
        <button
          className="px-4 py-1 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2379] transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2 cursor-pointer"
          disabled={!token || isRowLoading}
          onClick={() => {
            if (!token) {
              showAlert('error', 'Missing token');
              return;
            }
            setConfirmRow(r);
            setAlertOpen(true);
          }}
        >
          {isRowLoading ? (
            <>
              <span className="animate-spin inline-block size-4 border-[2px] border-current border-t-transparent rounded-full cursor-pointer" />
              Processing…
            </>
          ) : (
            'Refund Initiate'
          )}
        </button>
      </div>
    );
  };

  // confirmed refund action
  const handleConfirmRefund = async () => {
    if (!token || !confirmRow) return;
    try {
      setRefundLoadingId(confirmRow.id);
  
      // ✅ now sending transactionType too
      const res = await requestRefund(
        token as string,
        confirmRow.id,
        "Customer requested refund",          // (or any reason you want to show in backend)
        confirmRow.transactionType           // 👈 important
      );
  
      if (!res.error) {
        showAlert('success', res.message || 'Refund initiated successfully.');
        await fetchData();
      } else {
        showAlert('warning', res.message || 'Something went wrong.');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', 'Failed to initiate refund. Check console for details.');
    } finally {
      setRefundLoadingId(null);
      setAlertOpen(false);
      setConfirmRow(null);
    }
  };

  return (
    <>
      <DashboardListing<Row>
        id="cancelled-topups-table"
        title="Cancelled Top-ups"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading}
        emptyMessage="No cancelled transactions found"
        toolbar={toolbar}
        actions={null}
        actionsHeader="Quick Actions"
        rowActions={rowActions}
        onPageChange={(p) => setPage(p)}
        onLimitChange={(l) => {
          setLimit(l);
          setPage(1);
        }}
      />

      {/* Confirmation popup */}
      {alertOpen && confirmRow && (
        <CustomAlert
          open={alertOpen}
          title="Confirm refund"
          message={`Initiate refund for ${confirmRow.txnId}?`}
          confirmText="Yes"
          cancelText="Cancel"
          onClose={() => {
            setAlertOpen(false);
            setConfirmRow(null);
          }}
          onConfirm={handleConfirmRefund}
        />
      )}

      {/* Message popup (success / warning / error / info) */}
      {alertData && (
        <CustomAlert
          open={true}
          title="Message"
          message={alertData.message}
          confirmText="OK"
          onClose={() => setAlertData(null)}
        />
      )}
    </>
  );
}
