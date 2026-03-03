'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { fetchPartnerById, type Partner } from '@/lib/api/admin/partner';

type Props = {
  id: number;
  onClose: () => void;
};

const CONNECTED_WITH_LABEL: Record<number, string> = {
  1: 'Airtime',
  2: 'Electricity',
  3: 'Send Money',
};

const BADGE_CLASS: Record<number, string> = {
  1: 'bg-blue-50 text-blue-700 border-blue-200',
  2: 'bg-amber-50 text-amber-700 border-amber-200',
  3: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const fmtDate = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
};

// Absolute/relative logo handling
const resolveLogo = (baseUrl: string, logo?: string | null) =>
  !logo ? '' : /^https?:\/\//i.test(logo) ? logo : `${baseUrl}/${logo}`;

export default function ViewPartnerModal({ id, onClose }: Props) {
  const { data: session } = useSession();
  const token =
    (session as any)?.user?.token ??
    (session as any)?.token ??
    undefined;

  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL || 'http://sendbe.dapl.live:7009';

  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // lock scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // close on ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchPartnerById(id, token);
        if (!mounted) return;
        setPartner(res.partner);
      } catch (e: any) {
        if (!mounted) return;
        setErrorMsg(e?.message || 'Failed to fetch partner');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, token]);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Modal card */}
      <div className="relative bg-white w-[95%] max-w-3xl max-h-[85vh] rounded-xl shadow-2xl p-6 overflow-auto">
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-2xl leading-none"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>

        <h2 className="text-xl font-semibold mb-4">Partner Details</h2>

        {/* Loading skeleton */}
        {loading && (
          <div className="animate-pulse">
            <div className="h-6 w-40 bg-gray-200 rounded mb-6" />
            <div className="flex gap-6">
              <div className="h-24 w-24 bg-gray-200 rounded" />
              <div className="flex-1 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-200 rounded w-2/5" />
              </div>
            </div>
          </div>
        )}

        {/* Error state */}
        {!loading && errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded p-4 text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Content */}
        {!loading && partner && (
          <div className="bg-white">
            <div className="flex items-start gap-6">
              <img
                src={resolveLogo(baseUrl, partner.logo)}
                alt={partner.title}
                className="h-24 w-24 object-contain rounded bg-white"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.visibility =
                    'hidden';
                }}
              />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-[#5B2E91]">
                  {partner.title}
                </h3>
                <div className="mt-2">
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                      BADGE_CLASS[partner.connectedWith] ??
                      'bg-gray-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    {CONNECTED_WITH_LABEL[partner.connectedWith] ??
                      String(partner.connectedWith)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <Field label="Partner ID" value={partner.id} />
                  <Field
                    label="Connected With"
                    value={
                      CONNECTED_WITH_LABEL[partner.connectedWith] ??
                      String(partner.connectedWith)
                    }
                  />
                  <Field label="Creator" value={`${partner?.creator?.firstname} ${partner?.creator?.lastname} `} />
                  <Field label="Created At" value={fmtDate(partner.createdAt)} />
                  <Field label="Updated At" value={fmtDate(partner.updatedAt)} />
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
        )}
      </div>
    </div>
  );
}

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
      <span className="font-medium">{value ?? '—'}</span>
    </div>
  );
}
