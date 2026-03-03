// src/app/(admin)/admin/refunded/_section/RefundedContainer.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import DashboardListing, { type Column } from '../../user-listing/_section/DashboardListing';
import {
  fetchRefundApproved,
  type RefundTransaction,
  type RefundFilters,
} from '@/lib/api/admin/refunded';

function fmtDate(iso?: string | null) {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function truncate(text?: string | null, len = 80) {
  if (!text) return '-';
  return text.length > len ? text.slice(0, len) + '…' : text;
}

const sourceOptions = [
  { label: 'All', value: '' },
  { label: 'Topup', value: 'TOPUP' },
  { label: 'Send Money', value: 'SEND_MONEY' },
] as const;

export default function RefundedContainer() {
  const { data: session } = useSession();
  const token =
    (session as any)?.user?.token ??
    (session as any)?.token ??
    undefined;

  // table state
  const [rows, setRows] = useState<RefundTransaction[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [loading, setLoading] = useState<boolean>(false);
  const txType = (t: number | string) => {
    const n = typeof t === 'string' ? Number(t) : t;
    return n === 1 ? 'Airtime' : n === 2 ? 'Electricity' : n === 3 ? 'Send Money' : String(t);
  };
  const txStatus = (s: string | number) => {
    if (s === 5 || s === '5') return 'Refund Initiated';
    if (s === 4 || s === '4') return 'Refund Approved';
    if (s === 'REFUND_APPROVED') return 'Refund Approved';
    return String(s);
  };
  // filters
  const [keyword, setKeyword] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [source, setSource] = useState<'' | 'TOPUP' | 'SEND_MONEY'>('');

  const columns: Column<RefundTransaction>[] = useMemo(
    () => [
      { header: 'Txn ID', key: 'txnId', widthClass: 'w-44' },
      {
        header: 'Source',
        key: 'source',
        widthClass: 'w-36',
        render: (r) => (
            <span className="px-2 py-1 rounded-md bg-[#F4F1FA] text-[#5B2E91] whitespace-nowrap">
              {sourceOptions.find(o => o.value === r.source)?.label ?? r.source}
            </span>
          ),
      },
      {
        header: 'Type',
        key: 'transactionType',
        widthClass: 'w-28',
        render: (r) => txType(r.transactionType)
      },
      {
        header: 'User / Sender',
        key: 'user',
        widthClass: 'w-64',
        render: (r) =>
          r.source === 'TOPUP'
            ? (
              <div className="flex flex-col">
                <span className="font-medium">{r.user?.username ?? '-'}</span>
                <span className="text-xs text-gray-500">
                  {r.user?.email ?? r.mobile ?? '-'}
                </span>
              </div>
            )
            : (
              <div className="flex flex-col">
                <span className="font-medium">{r.sender?.username ?? '-'}</span>
                <span className="text-xs text-gray-500">
                  {r.sender?.email ?? r.mobile ?? '-'}
                </span>
              </div>
            ),
      },
      {
        header: 'Recipient',
        key: 'recipient',
        widthClass: 'w-60',
        render: (r) =>
          r.recipient ? (
            <div className="flex flex-col">
              <span className="font-medium">
                {r.recipient.firstName} {r.recipient.lastName}
              </span>
              <span className="text-xs text-gray-500">
                {r.recipient.mobile} {r.recipient.city ? `• ${r.recipient.city}` : ''}
              </span>
            </div>
          ) : (
            <span className="text-gray-500">—</span>
          ),
      },
      {
        header: 'MNO / Meter',
        key: 'mno',
        widthClass: 'w-[18rem]',
        render: (r) => (
          <div className="flex flex-col">
            <span className="font-medium">{r.mno ?? '-'}</span>
            {r.meterNumber ? (
              <span className="text-xs text-gray-500">Meter: {r.meterNumber}</span>
            ) : null}
          </div>
        ),
      },
      {
        header: 'Amount',
        key: 'amount',
        widthClass: 'w-32',
        render: (r) => (
          <span className="font-medium">
            {typeof r.amount === 'number' ? r.amount.toFixed(2) : r.amount} {r.currency}
          </span>
        ),
      },
      {
        header: 'Status',
        key: 'status',
        widthClass: 'w-40',
        render: (r) => (
            <span className="px-2 py-1 rounded-md bg-[#F4F1FA] text-[#37a737] whitespace-nowrap">
              {txStatus(r.status)}
            </span>
          )
      },
      {
        header: 'Approved By',
        key: 'approvedByName',
        widthClass: 'w-56',
        render: (r) => (
          <div className="flex flex-col">
            <span className="font-medium">{r.approvedByName ?? '-'}</span>
            <span className="text-xs text-gray-500">
              {r.approvedByUsername ? `(${r.approvedByUsername})` : ''}
            </span>
          </div>
        ),
      },
      {
        header: 'Created At',
        key: 'createdAt',
        widthClass: 'w-44',
        render: (r) => fmtDate(r.createdAt),
      },
    ],
    []
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const filters: RefundFilters = {
        page,
        perPage: limit,
        keyword: keyword || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        source: (source || undefined) as any,
      };
      const res = await fetchRefundApproved(filters, token, process.env.NEXT_PUBLIC_API_URL);
      setRows(res.transactions || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch refund-approved transactions', err);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, keyword, startDate, endDate, source, token]);

  // initial load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toolbar = (
    <div className="flex flex-wrap gap-2 items-center">
      <input
        className="border rounded-lg px-3 py-2 min-w-56"
        placeholder="Search (txnId, mobile, email…) "
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            setPage(1);
            fetchData();
          }
        }}
      />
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
        className="px-3 py-2 rounded-lg border"
        onClick={() => {
          setKeyword('');
          setStartDate('');
          setEndDate('');
          setSource('');
          setPage(1);
          fetchData();
        }}
      >
        Reset
      </button>
    </div>
  );

  return (
    <DashboardListing<RefundTransaction>
      id="refund-approved-table"
      title="Refund Approved"
      columns={columns}
      data={rows}
      total={total}
      page={page}
      limit={limit}
      loading={loading}
      toolbar={toolbar}
      onPageChange={(p) => {
        setPage(p);
        // fetch on page change
        setTimeout(fetchData, 0);
      }}
      onLimitChange={(l) => {
        setLimit(l);
        setPage(1);
        // fetch on limit change
        setTimeout(fetchData, 0);
      }}
    />
  );
}
