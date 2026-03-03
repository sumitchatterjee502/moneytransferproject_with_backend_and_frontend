"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { type Column } from "../../user-listing/_section/DashboardListing";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import {
  listTransactionConfigs,
  addTransactionConfig,
  editTransactionConfig,
  type AddTransactionConfigPayload,
  type EditTransactionConfigPayload,
} from "@/lib/api/admin/transactionConfig";

import AddTransaction from "./AddTransaction";
import EditTransaction from "./EditTransaction";

// Match EXACT server payload for rows
export type ApiRow = {
  id: number;
  transactionType: string;
  transactionFee: string;
  currency: string;
  minimumValue: string;
  maximumValue: string;
  minimumDenomination: string;
  approvedPaymentCardsLink: string | null;
  transactionReferencePrefix: string;
  status: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: number;
    email: string;
    username: string;
    firstname: string;
    lastname: string;
  } | null;
  createdByName?: string | null;
  priceList?: string[] | string; // Can be array or JSON string like "[\"100\",\"200\",\"600\"]"
  pricelist?: string[] | string; // Alternative property name (lowercase)
  priceListZwg?: string[] | string; // ZWG price list - can be array or JSON string
  pricelistZwg?: string[] | string; // Alternative property name (lowercase)
};

type Filters = {
  page?: number;
  limit?: number;
  transactionType?: string | "";
  currency?: string | "";
  status?: boolean | undefined;
};

const TransactionContainer: React.FC = () => {
  const { data: session } = useSession();
  const accessToken = (session?.user as any)?.token as string | undefined;

  const [rows, setRows] = useState<ApiRow[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState<ApiRow | null>(null);

  const [filters, setFilters] = useState<Filters>({
    page: 1,
    limit: 50,
    transactionType: "",
    currency: "",
  });

  const setPatch = (patch: Partial<Filters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const fetchConfigs = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res: any = await listTransactionConfigs(accessToken, filters as any);
      const items: ApiRow[] = res?.responseData?.data ?? res?.data ?? [];
      const totalItems: number | undefined =
        res?.responseData?.pagination?.totalItems ??
        res?.pagination?.totalItems ??
        items.length;

      setRows(items);
      setTotal(totalItems);
    } catch (e) {
      console.error(e);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [accessToken, filters]);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const fmtDate = (iso?: string) =>
    iso ? new Date(iso).toLocaleString() : "-";
  const formatTwoDecimals = (val: string | number) => {
    const num = Number(val);
    if (isNaN(num)) return val;
    return num.toFixed(2); // always 2 decimals
  };
  
  
  const columns: Column<ApiRow>[] = [
    { key: "id", header: "ID" },
    { key: "transactionType", header: "Transaction Type" },
    // { key: "transactionFee", header: "Transaction Fee" , render: (t) => formatTwoDecimals(t.transactionFee)},
    { key: "currency", header: "Currency" },
    { key: "minimumValue", header: "Min Value", render: (t) => formatTwoDecimals(t.minimumValue) },
    { key: "maximumValue", header: "Max Value" , render: (t) => formatTwoDecimals(t.maximumValue)},
    { key: "minimumDenomination", header: "Min Denomination"  , render: (t) => formatTwoDecimals(t.minimumDenomination)},
    {
      key: "approvedPaymentCardsLink",
      header: "Approved Cards Link",
      render: (t) =>
        t.approvedPaymentCardsLink ? (
          <a
            href={t.approvedPaymentCardsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Open
          </a>
        ) : (
          "—"
        ),
    },
    { key: "transactionReferencePrefix", header: "Ref Prefix" },
    {
      key: "status",
      header: "Status",
      render: (t) => (t.status ? "Active" : "Inactive"),
    },
    {
      key: "createdByName",
      header: "Created By",
      render: (t) => t.createdByName ?? "—",
    },
    {
      key: "createdAt",
      header: "Created At",
      render: (t) => fmtDate(t.createdAt),
    },
  ];

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      {/* Transaction Type */}
      <select
        value={filters.transactionType ?? ""}
        onChange={(e) => setPatch({ transactionType: e.target.value as any, page: 1 })}
        className="w-full border rounded-lg px-3 py-2"
      >
        <option value="">All Types</option>
        <option value="SEND_MONEY">SEND_MONEY</option>
        <option value="AIRTIME">AIRTIME</option>
        <option value="ELECTRICITY">ELECTRICITY</option>
      </select>

      {/* Currency */}
      <input
        type="text"
        placeholder="Currency (e.g., GBP)"
        value={filters.currency ?? ""}
        onChange={(e) => setPatch({ currency: e.target.value.toUpperCase(), page: 1 })}
        className="w-full border rounded-lg px-3 py-2"
      />

      {/* Status */}
      <select
        value={filters.status === undefined ? "" : String(filters.status)}
        onChange={(e) =>
          setPatch({
            status: e.target.value === "" ? undefined : e.target.value === "true",
            page: 1,
          })
        }
        className="w-full border rounded-lg px-3 py-2"
      >
        <option value="">All Status</option>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>

      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => setAddOpen(true)}
      >
        + Add
      </button>
    </div>
  );

  // CREATE
  async function handleCreate(payload: AddTransactionConfigPayload) {
    if (!accessToken) return;
    try {
      await addTransactionConfig(accessToken, payload);
      setAddOpen(false);
      fetchConfigs();
    } catch (e) {
      console.error(e);
    }
  }

  // EDIT
  function openEdit(row: ApiRow) {
    setEditRow(row);
    setEditOpen(true);
  }

  async function handleEditSave(payload: EditTransactionConfigPayload) {
    if (!accessToken) return;
    try {
      await editTransactionConfig(accessToken, payload);
      setEditOpen(false);
      setEditRow(null);
      // API returns varied envelope; simplest is to refetch
      fetchConfigs();
    } catch (e) {
      console.error(e);
    }
  }

  // QUICK TOGGLE (status)
  async function handleQuickToggleStatus(row: ApiRow) {
    await handleEditSave({ id: row.id, status: !row.status });
  }

  return (
    <>
      <DashboardListing<ApiRow>
        title="Transaction Configs"
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        toolbar={toolbar}
        emptyMessage="No transaction configs found"
        onPageChange={(page) => setPatch({ page })}
        onLimitChange={(limit) => setPatch({ limit, page: 1 })}
        rowActions={(row) => (
          <div className="flex items-center gap-2">
           <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
              onClick={() => openEdit(row)}
              
            />
             
            <button
              className="px-4 py-2  rounded-md bg-[#5B2E91] text-white text-sm cursor-pointer"
              onClick={() => handleQuickToggleStatus(row)}
              title="Toggle status"
            >
              {row.status ? "Deactivate" : "Activate"}
            </button>
          </div>
        )}
      />

      {addOpen && (
        <AddTransaction
          onSave={handleCreate}
          onCancel={() => setAddOpen(false)}
        />
      )}

      {editOpen && editRow && (
        <EditTransaction
          row={editRow}
          onSave={handleEditSave}
          onCancel={() => {
            setEditOpen(false);
            setEditRow(null);
          }}
        />
      )}
    </>
  );
};

export default TransactionContainer;
