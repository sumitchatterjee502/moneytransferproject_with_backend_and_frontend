'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { fetchPartnerById, type Partner } from '@/lib/api/admin/partner';

function fmtDate(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
}

const CONNECTED_WITH_LABEL: Record<number, string> = {
  1: 'Airtime',
  2: 'Electricity',
  3: 'Send Money',
};

const cwBadgeClass: Record<number, string> = {
  1: 'bg-blue-50 text-blue-700 border-blue-200',
  2: 'bg-amber-50 text-amber-700 border-amber-200',
  3: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const PartnerDetails: React.FC = () => {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const token =
    (session as any)?.user?.token ??
    (session as any)?.token ??
    undefined;

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://sendbe.dapl.live:7009';

  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const id = useMemo(() => Number(params?.id), [params?.id]);

  useEffect(() => {
    if (!id) return;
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

  if (loading) {
    return (
      <section className="p-4 lg:p-6">
        <div className="bg-white rounded-2xl shadow-md border border-[#E5E4F1] p-6">
          <div className="animate-pulse h-6 w-40 bg-gray-200 rounded mb-6" />
          <div className="flex gap-6">
            <div className="h-24 w-24 bg-gray-200 rounded" />
            <div className="flex-1 space-y-3">
              <div className="h-4 bg-gray-200 rounded w-1/3" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-200 rounded w-2/5" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (errorMsg) {
    return (
      <section className="p-4 lg:p-6">
        <div className="bg-white rounded-2xl shadow-md border border-red-200 p-6">
          <p className="text-red-700">{errorMsg}</p>
          <button
            className="mt-4 px-4 py-2 rounded-lg border"
            onClick={() => router.back()}
          >
            Go Back
          </button>
        </div>
      </section>
    );
  }

  if (!partner) {
    return (
      <section className="p-4 lg:p-6">
        <div className="bg-white rounded-2xl shadow-md border border-[#E5E4F1] p-6">
          <p>No partner found.</p>
          <button
            className="mt-4 px-4 py-2 rounded-lg border"
            onClick={() => router.back()}
          >
            Go Back
          </button>
        </div>
      </section>
    );
  }

  const label = CONNECTED_WITH_LABEL[partner.connectedWith] ?? String(partner.connectedWith);
  const badgeCls = cwBadgeClass[partner.connectedWith] ?? 'bg-gray-50 text-gray-700 border-gray-200';

  return (
    <section className="p-4 lg:p-6 space-y-4">
      <button
        className="px-4 py-2 rounded-lg border"
        onClick={() => router.back()}
      >
        ← Back
      </button>

      <div className="bg-white rounded-2xl shadow-md border border-[#E5E4F1] p-6">
        <div className="flex items-start gap-6">
          <img
            src={`${baseUrl}/${partner.logo}`}
            alt={partner.title}
            className="h-24 w-24 object-contain rounded"
          />
          <div className="flex-1">
            <h1 className="text-xl font-semibold text-[#5B2E91]">{partner.title}</h1>
            <div className="mt-2">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${badgeCls}`}>
                {label}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-gray-500">Partner ID</div>
                <div className="font-medium">{partner.id}</div>
              </div>
              <div>
                <div className="text-gray-500">Created By</div>
                <div className="font-medium">{partner.createdBy}</div>
              </div>
              <div>
                <div className="text-gray-500">Created At</div>
                <div className="font-medium">{fmtDate(partner.createdAt)}</div>
              </div>
              <div>
                <div className="text-gray-500">Updated At</div>
                <div className="font-medium">{fmtDate(partner.updatedAt)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PartnerDetails;
