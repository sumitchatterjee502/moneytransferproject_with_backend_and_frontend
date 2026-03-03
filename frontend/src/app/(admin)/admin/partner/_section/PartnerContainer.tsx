'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import DashboardListing, { type Column } from '../../user-listing/_section/DashboardListing';
import {
  fetchPartners,
  createPartner,
  updatePartner,
  deletePartner,
  type Partner,
  type CreatePartnerPayload,
} from '@/lib/api/admin/partner';
import AddPartnerForm from './AddPartnerForm';
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useRouter } from 'next/navigation';
import CustomAlert from '../../../../component/common/CustomAlert'; // 👈 adjust path if needed
import ViewPartnerModal from '../_section/ViewPartnerModal';
function fmtDate(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
}

// small helper: absolute/relative logo handling
function resolveLogo(baseUrl: string, logo?: string | null) {
  if (!logo) return '';
  return /^https?:\/\//i.test(logo) ? logo : `${baseUrl}/${logo}`;
}

type AlertState = {
  open: boolean;
  title?: string;
  message: string;
  onConfirm?: (() => void) | null;
  confirmText?: string;
  cancelText?: string;
  duration?: number;
};

export default function PartnerContainer() {
  const { data: session } = useSession();
  const router = useRouter();
  const authToken =
    (session as any)?.user?.token ??
    (session as any)?.token ??
    undefined;

  const [rows, setRows] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editingRow, setEditingRow] = useState<Partner | null>(null);
  const [viewPartnerId, setViewPartnerId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<number | undefined>(undefined);
  const [total, setTotal] = useState<number | undefined>(undefined);

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://sendbe.dapl.live:7009';

  const CONNECTED_WITH_LABEL: Record<number, string> = {
    1: 'Airtime',
    2: 'Electricity',
    3: 'Send Money',
  };
  const txRouteFor = (r: Partner) => {
    switch (r.connectedWith) {
      case 3:
        return '/admin/partner/user-transaction/send-money'; // Send Money
      case 1: // Airtime
      case 2: // Electricity
      default:
        return '/admin/partner/user-transaction';
    }
  };
  const cwBadgeClass: Record<number, string> = {
    1: 'bg-blue-50 text-blue-700 border-blue-200',
    2: 'bg-amber-50 text-amber-700 border-amber-200',
    3: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  // ---------- Alert state ----------
  const [alert, setAlert] = useState<AlertState>({ open: false, message: '' });
  const closeAlert = useCallback(() => setAlert(a => ({ ...a, open: false, onConfirm: null })), []);
  const quickOk = useCallback((message: string, title = 'Done') => {
    setAlert({ open: true, title, message, duration: 1600 });
  }, []);
  const showError = useCallback((message: string) => {
    setAlert({ open: true, title: 'Error', message });
  }, []);
  const confirm = useCallback((opts: Omit<AlertState, 'open'>) => {
    setAlert({ open: true, cancelText: 'Cancel', confirmText: 'Confirm', ...opts });
  }, []);

  const loadPartners = async () => {
    setLoading(true);
    try {
      const res = await fetchPartners(authToken);
      setRows(res.data ?? []);
      setPage(res.pagination?.currentPage ?? 1);
      setLimit(res.pagination?.itemsPerPage);
      setTotal(res.pagination?.totalItems);
    } catch (e: any) {
      console.error(e);
      showError(e?.response?.data?.message || e?.message || 'Failed to fetch partners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  const handleSavePartner = async (payload: CreatePartnerPayload) => {
    if (!authToken) {
      showError('Not authenticated');
      return;
    }
    try {
      await createPartner(authToken, payload);
      setShowAdd(false);
      quickOk('Partner created successfully');
      await loadPartners();
    } catch (e: any) {
      showError(e?.response?.data?.message || e?.message || 'Failed to create partner');
    }
  };

  const handleOpenEdit = (row: Partner) => {
    setEditingRow(row);
    setShowEdit(true);
  };

  const handleUpdatePartner = async (payload: CreatePartnerPayload) => {
    if (!authToken || !editingRow) return;
    try {
      await updatePartner(authToken, { id: editingRow.id, ...payload });
      setShowEdit(false);
      setEditingRow(null);
      quickOk('Partner updated successfully');
      await loadPartners();
    } catch (e: any) {
      showError(e?.response?.data?.message || e?.message || 'Failed to update partner');
    }
  };

  const handleDelete = (row: Partner) => {
    if (!authToken) {
      showError('Not authenticated');
      return;
    }
    confirm({
      title: 'Delete partner?',
      message: `Are you sure you want to delete “${row.title}”? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          closeAlert(); // close confirm before doing work
          await deletePartner(authToken, row.id);
          quickOk('Partner deleted');
          await loadPartners();
        } catch (e: any) {
          showError(e?.response?.data?.message || e?.message || 'Failed to delete partner');
        }
      },
    });
  };

  const columns: Column<Partner>[] = useMemo(
    () => [
      {
        header: 'Logo',
        key: 'logo',
        widthClass: 'w-28',
        render: (r) => (
          <img
            src={resolveLogo(baseUrl, r.logo)}
            alt={r.title}
            className="h-10 w-10 object-contain rounded bg-white"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }}
          />
        ),
      },
      { header: 'Title', key: 'title', className: 'font-medium' },
      {
        header: 'Connected With',
        key: 'connectedWith',
        render: (r) => {
          const label = CONNECTED_WITH_LABEL[r.connectedWith] ?? String(r.connectedWith ?? '-');
          const cls = cwBadgeClass[r.connectedWith] ?? 'bg-gray-50 text-gray-700 border-gray-200';
          return (
            <span
              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${cls}`}
            >
              {label}
            </span>
          );
        },
      },
      { header: 'Created At', key: 'createdAt', render: (r) => fmtDate(r.createdAt) },
    ],
    [baseUrl]
  );

  return (
    <>
      <DashboardListing<Partner>
        title="Partners"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading}
        emptyMessage="No partners found"
        onPageChange={(p) => setPage(p)}
        onLimitChange={(l) => setLimit(l)}
        toolbar={
          <button
            className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => setShowAdd(true)}
          >
            Create Partner
          </button>
        }
        actionsHeader="Actions"
        rowActions={(row) => (
          <div className="flex gap-2 items-center">
            <PencilSquareIcon
              className="w-6 h-6 text-green-600 cursor-pointer"
              onClick={() => handleOpenEdit(row)}
              title="Edit"
            />
            <TrashIcon
              className="w-6 h-6 text-red-600 cursor-pointer"
              onClick={() => handleDelete(row)}
              title="Delete"
            />
            <button
              className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white cursor-pointer"
              onClick={() => setViewPartnerId(row.id)}
            >
              View
            </button>
            <button
              className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white cursor-pointer"
              onClick={() => {
                const base = txRouteFor(row);
                const qs = new URLSearchParams({
                  partnerName: row.title || '',
                  ...(row.connectedWith === 1 ? { type: '1' } : {}),
                  ...(row.connectedWith === 2 ? { type: '2' } : {}),
                }).toString();
                router.push(`${base}?${qs}`);
              }}
            >
              Transaction
            </button>

          </div>
        )}
      />

      {showAdd && (
        <AddPartnerForm
          formTitle="Create Partner"
          submitLabel="Create"
          onSave={handleSavePartner}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {showEdit && editingRow && (
        <AddPartnerForm
          formTitle="Edit Partner"
          submitLabel="Update"
          initial={{
            title: editingRow.title,
            connectedWith: editingRow.connectedWith,
            logo: resolveLogo(baseUrl, editingRow.logo),
          }}
          onSave={handleUpdatePartner}
          onCancel={() => {
            setShowEdit(false);
            setEditingRow(null);
          }}
        />
      )}

      {/* CustomAlert mounted once, controlled via state */}
      <CustomAlert
        open={alert.open}
        title={alert.title}
        message={alert.message}
        onClose={closeAlert}
        onConfirm={alert.onConfirm ?? undefined}
        confirmText={alert.confirmText}
        cancelText={alert.cancelText}
        duration={alert.duration}
      />
      {viewPartnerId !== null && (
        <ViewPartnerModal
          id={viewPartnerId}
          onClose={() => setViewPartnerId(null)}
        />
      )}
    </>
  );
}
