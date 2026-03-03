// src/app/(admin)/admin/refund-registered/_section/RefundRegisteredContainer.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import DashboardListing, { type Column } from '../../user-listing/_section/DashboardListing';
import {
  getRefundRequestTransactions,
  approveRefund,
  type RefundTxn,
  type RefundListResponse,
} from '@/lib/api/admin/refundTopups';
import CustomAlert from '../../../../component/common/CustomAlert';

type Row = RefundTxn;

function fmtAmount(curr: string, amt: string) {
  const n = Number(amt);
  if (Number.isNaN(n)) return `${curr} ${amt}`;
  return `${curr} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
const fmtDateTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : '-');
const txType = (t: number) => (t === 1 ? 'Airtime' : t === 2 ? 'Electricity' : t === 3 ? 'Send Money' : String(t));
const txStatus = (s: string | number) => {
  if (s === 'REFUND_INITIATED') return 'Refund Initiated';
  if (s === 5 || s === '5') return 'Refund Initiated';
  if (s === 'REFUND_REQUESTED') return 'Refund Initiated';
  return String(s);
};
export default function RefundRegisteredContainer() {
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

  // filters
  const [keyword, setKeyword] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>(''); 

  const TYPE_OPTIONS = [
    { value: '',  label: 'All types' },
    { value: '1', label: 'Airtime' },
    { value: '2', label: 'Electricity' },
    { value: '3', label: 'Send Money' },
  ];
  // approve-in-flight
  const [approveLoadingId, setApproveLoadingId] = useState<number | null>(null);

  // confirmation modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmRow, setConfirmRow] = useState<Row | null>(null);

  // message popup
  const [msgAlert, setMsgAlert] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res: RefundListResponse = await getRefundRequestTransactions(token, {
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
      console.error('Failed to fetch refund-registered transactions', e);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token, page, limit, startDate, endDate, keyword , typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columns: Column<Row>[] = useMemo(
    () => [
      { header: 'Txn Ref', key: 'txnId', widthClass: 'w-40', className: 'font-medium' },
      { header: 'Type', key: 'transactionType', widthClass: 'w-28', render: (r) => txType(r.transactionType) },
      { header: 'MNO', key: 'mno', widthClass: 'w-36' },
      { header: 'Amount', key: 'amount', widthClass: 'w-40', render: (r) => fmtAmount(r.currency, r.amount) },
      { header: 'Mobile', key: 'mobile', widthClass: 'w-40', render: (r) => r.mobile || '-' },
      { header: 'Meter Number', key: 'meterNumber', widthClass: 'w-48', render: (r) => r.meterNumber || '-' },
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
      { header: 'Message', key: 'message', widthClass: 'w-[18rem]', render: (r) => r.message ?? '-' },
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
      <input type="date" className="border rounded-lg px-3 py-2" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      <input type="date" className="border rounded-lg px-3 py-2" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
      <button
        className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => {
          setPage(1);
          fetchData();
        }}
      >
        Apply
      </button>
      <button
        className="px-4 py-2 rounded-lg border cursor-pointer"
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

  // Confirmed approve handler
  const handleApproveConfirm = async () => {
    if (!token || !confirmRow) return;
    try {
      setApproveLoadingId(confirmRow.id);
      const res = await approveRefund(token as string, confirmRow.id , confirmRow.transactionType);
      if (!res.error) {
        const ref = res.responseData?.[0]?.refundReference ?? '';
        setMsgAlert(`${res.message}${ref ? `\nRefund Ref: ${ref}` : ''}`);
        await fetchData();
      } else {
        setMsgAlert(res.message || 'Something went wrong.');
      }
    } catch (err) {
      console.error(err);
      setMsgAlert('Failed to approve refund. Check console for details.');
    } finally {
      setApproveLoadingId(null);
      setConfirmOpen(false);
      setConfirmRow(null);
    }
  };

  // Row actions → open confirmation modal
  const rowActions = (r: Row) => {
    const isRowLoading = approveLoadingId === r.id;
    return (
      <div className="flex gap-2">
        <button
          className="px-4 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2 cursor-pointer"
          disabled={!token || isRowLoading}
          onClick={() => {
            if (!token) {
              setMsgAlert('Missing token');
              return;
            }
            setConfirmRow(r);
            setConfirmOpen(true);
          }}
        >
          {isRowLoading ? (
            <>
              <span className="animate-spin inline-block size-4 border-[2px] border-current border-t-transparent rounded-full" />
              Approving…
            </>
          ) : (
            'Approve'
          )}
        </button>

      </div>
    );
  };

  return (
    <>
      <DashboardListing<Row>
        id="refund-registered-table"
        title="Refund Requests"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading}
        emptyMessage="No refund-request transactions found"
        toolbar={toolbar}
        actions={null}
        rowActions={rowActions}
        actionsHeader="Action"
        onPageChange={(p) => setPage(p)}
        onLimitChange={(l) => {
          setLimit(l);
          setPage(1);
        }}
      />

      {/* Confirmation popup */}
      {confirmOpen && confirmRow && (
        <CustomAlert
          open={confirmOpen}
          title="Approve refund"
          message={`Approve refund for ${confirmRow.txnId}?`}
          confirmText="Yes"
          cancelText="Cancel"
          onClose={() => {
            setConfirmOpen(false);
            setConfirmRow(null);
          }}
          onConfirm={handleApproveConfirm}
        />
      )}

      {/* Message popup */}
      {msgAlert && (
        <CustomAlert
          open={true}
          title="Message"
          message={msgAlert}
          confirmText="OK"
          onClose={() => setMsgAlert(null)}
        />
      )}
    </>
  );
}
