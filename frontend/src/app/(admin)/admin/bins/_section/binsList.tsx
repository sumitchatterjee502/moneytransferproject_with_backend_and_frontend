// src/app/(protected)/bins/_components/BinsList.tsx
"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import DashboardListing, {
  type Column,
} from "../../user-listing/_section/DashboardListing";
import {
  fetchApprovedBins,
  createApprovedBin,
  updateApprovedBin,
  deleteApprovedBin,
} from "@/lib/api/bins";
import { useSession } from "next-auth/react";
import AddBin from "./AddBin";
import type { CreateApprovedBinPayload } from "@/lib/api/bins";
import {
  SiVisa,
  SiMastercard,
  SiAmericanexpress,
  SiDiscover,
} from "react-icons/si";
import CustomAlert from "@/app/component/common/CustomAlert";
import { TrashIcon, PencilSquareIcon } from "@heroicons/react/24/outline";

const RuPayIcon: React.FC = () => (
  <svg
    width="40"
    height="18"
    viewBox="0 0 200 80"
    xmlns="http://www.w3.org/2000/svg"
  >
    <text
      x="10"
      y="50"
      fontSize="40"
      fontWeight="700"
      fill="#004B8D"
      fontFamily="Arial, Helvetica, sans-serif"
      style={{ fontStyle: "italic" }}
    >
      Ru
    </text>
    <text
      x="75"
      y="50"
      fontSize="40"
      fontWeight="700"
      fill="#F47920"
      fontFamily="Arial, Helvetica, sans-serif"
      style={{ fontStyle: "italic" }}
    >
      Pay
    </text>
  </svg>
);
const MaestroIcon = () => (
    <div className="w-10 h-6 rounded-sm flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-y-0 left-0 w-1/2 bg-[#0064FF]" />
      <div className="absolute inset-y-0 right-0 w-1/2 bg-[#D9222A]" />
      <div className="relative text-[9px] font-semibold text-white tracking-tight">
        maestro
      </div>
    </div>
  );
type Bin = {
    id: number;
    bin_number: string;
    bin_brand: string;
    status: number;
    created_by: string;
    createdAt: string;
    updatedAt: string;
  };

  const BrandBadge: React.FC<{ brand?: string }> = ({ brand }) => {
    const b = (brand || "").toLowerCase();
  
    if (b.includes("visa")) {
      return (
        <div className="flex items-center gap-1">
          <SiVisa className="text-xl text-[#1a1f71]" />
        </div>
      );
    }
    if (b.includes("mastercard")) {
      return (
        <div className="flex items-center gap-1">
          <SiMastercard className="text-xl text-[#EB001B]" />
        </div>
      );
    }
    if (b.includes("american") || b.includes("amex")) {
      return (
        <div className="flex items-center gap-1">
          <SiAmericanexpress className="text-xl text-[#2E77BC]" />
        </div>
      );
    }
    if (b.includes("discover")) {
      return (
        <div className="flex items-center gap-1">
          <SiDiscover className="text-xl text-[#FF6000]" />
        </div>
      );
    }
    if (b.includes("rupay")) {
      return (
        <div className="flex items-center gap-1">
          <RuPayIcon />
        </div>
      );
    }
    // ✅ Maestro support in table
    if (b.includes("maestro")) {
      return (
        <div className="flex items-center gap-1">
          <MaestroIcon />
        </div>
      );
    }
  
    return <span className="text-xs text-gray-400">—</span>;
  };

const BinsList: React.FC = () => {
  const { data: session } = useSession();
  const token = (session as any)?.user?.token;

  const [statusFilter, setStatusFilter] =
    useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // 🔍 Search states
  const [searchInput, setSearchInput] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");

  const [rows, setRows] = useState<Bin[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Create / update
  const [showAdd, setShowAdd] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editingBin, setEditingBin] = useState<Bin | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Delete
  const [deleteLoadingId, setDeleteLoadingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [binToDelete, setBinToDelete] = useState<Bin | null>(null);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);

  const loadBins = useCallback(
    async (tokenArg: string, pageArg: number, limitArg: number) => {
      setLoading(true);
      setError(null);
      try {
        const statusParam =
          statusFilter === "ACTIVE"
            ? 1
            : statusFilter === "INACTIVE"
            ? 0
            : undefined;

        const res = await fetchApprovedBins(
          {
            page: pageArg,
            limit: limitArg,
            keyword: searchKeyword, // 🔍 use current applied keyword
            status: statusParam,
          },
          tokenArg
        );

        const responseData = res?.responseData;
        if (!responseData) {
          setRows([]);
          setTotal(0);
          return;
        }

        const list: Bin[] = responseData.list ?? [];
        const apiTotal: number = responseData.total ?? list.length;

        setRows(list);
        setTotal(apiTotal);
      } catch (err: any) {
        console.error(err);
        setError(
          err?.message || "Failed to load approved BINs. Please try again."
        );
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, searchKeyword] // 🔁 refetch when status or keyword changes
  );

  useEffect(() => {
    if (!token) return;
    loadBins(token, page, limit);
  }, [token, page, limit, loadBins]);

  const handleCreate = async (payload: CreateApprovedBinPayload) => {
    if (!token) return;

    setCreateError(null);
    try {
      setCreateLoading(true);
      await createApprovedBin(payload, token);

      setShowAdd(false);
      await loadBins(token, page, limit);
    } catch (err: any) {
      console.error(err);
      setCreateError(
        err?.message || "Failed to create BIN. Please try again."
      );
    } finally {
      setCreateLoading(false);
    }
  };

  const handleUpdate = async (id: number, payload: CreateApprovedBinPayload) => {
    if (!token) return;

    setUpdateError(null);
    try {
      setUpdateLoading(true);
      await updateApprovedBin(id, payload, token);

      setEditingBin(null);
      await loadBins(token, page, limit);
    } catch (err: any) {
      console.error(err);
      setUpdateError(
        err?.message || "Failed to update BIN. Please try again."
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  // 👇 open delete alert
  const handleDeleteClick = (row: Bin) => {
    setDeleteError(null);
    setBinToDelete(row);
    setShowDeleteAlert(true);
  };

  const confirmDelete = async () => {
    if (!token || !binToDelete) return;

    try {
      setDeleteLoadingId(binToDelete.id);
      await deleteApprovedBin(binToDelete.id, token);
      setShowDeleteAlert(false);
      setBinToDelete(null);
      await loadBins(token, page, limit);
    } catch (err: any) {
      console.error(err);
      setDeleteError(
        err?.message || "Failed to delete BIN. Please try again."
      );
    } finally {
      setDeleteLoadingId(null);
    }
  };

  const columns: Column<Bin>[] = useMemo(
    () => [
      {
        key: "bin_number",
        header: "BIN Number",
        widthClass: "w-56",
      },
      {
        key: "bin_brand",
        header: "Brand",
        widthClass: "w-40",
        render: (row) => <BrandBadge brand={row.bin_brand} />,
      },
      {
        key: "status",
        header: "Status",
        widthClass: "w-32",
        render: (row) => (
          <span
            className={
              row.status === 1
                ? "inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700"
                : "inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700"
            }
          >
            {row.status === 1 ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "Created At",
        widthClass: "w-56",
        render: (row) =>
          new Date(row.createdAt).toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          }),
      },
      {
        key: "actions",
        header: "Actions",
        widthClass: "w-40",
        render: (row) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="p-2 rounded-lg hover:bg-gray-100 transition"
              onClick={() => setEditingBin(row)}
              aria-label="Edit BIN"
            >
              <PencilSquareIcon className="w-5 h-5 text-green-600" />
            </button>

            <button
              type="button"
              className="p-2 rounded-lg hover:bg-red-100 transition disabled:opacity-50"
              onClick={() => handleDeleteClick(row)}
              disabled={deleteLoadingId === row.id}
              aria-label="Delete BIN"
            >
              {deleteLoadingId === row.id ? (
                <span className="text-xs text-red-600">...</span>
              ) : (
                <TrashIcon className="w-5 h-5 text-red-600" />
              )}
            </button>
          </div>
        ),
      },
    ],
    [deleteLoadingId, handleDeleteClick]
  );

  // 🔍 Apply search when clicking Search or pressing Enter
  const applySearch = () => {
    setSearchKeyword(searchInput.trim());
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearchKeyword("");
    setPage(1);
  };

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center w-full">
      {/* Status Filter */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">Status:</span>
        <select
          className="border rounded-lg px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(e) => {
            const value = e.target.value as "ALL" | "ACTIVE" | "INACTIVE";
            setStatusFilter(value);
            setPage(1);
          }}
        >
          <option value="ALL">All</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* 🔍 Search Bar */}
      <div className="flex items-center gap-2 flex-1 max-w-sm">
        <input
          type="text"
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Search by BIN number or brand..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") applySearch();
          }}
        />
        <button
          type="button"
          className="px-3 py-2 rounded-lg bg-gray-100 text-sm hover:bg-gray-200"
          onClick={applySearch}
        >
          Search
        </button>
        {searchKeyword && (
          <button
            type="button"
            className="px-3 py-2 rounded-lg border text-sm text-gray-600 hover:bg-gray-50"
            onClick={clearSearch}
          >
            Clear
          </button>
        )}
      </div>

      {/* Add Button */}
      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2378] transition"
        onClick={() => setShowAdd(true)}
      >
        + Add Bin
      </button>
    </div>
  );

  return (
    <div className="w-full">
      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {deleteError && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {deleteError}
        </div>
      )}

      <DashboardListing<Bin>
        id="approved-bins-table"
        title="Approved BINs"
        columns={columns}
        data={rows}
        total={total}
        page={page}
        limit={limit}
        loading={loading || !token}
        emptyMessage="No BINs found"
        toolbar={toolbar}
        onPageChange={setPage}
        onLimitChange={(newLimit) => {
          setLimit(newLimit);
          setPage(1);
        }}
      />

      {showAdd && (
        <AddBin
          onSave={handleCreate}
          onCancel={() => {
            if (createLoading) return;
            setShowAdd(false);
            setCreateError(null);
          }}
          loading={createLoading}
          error={createError}
          initialValue={null}
          mode="add"
        />
      )}

      {editingBin && (
        <AddBin
          onSave={(payload: CreateApprovedBinPayload) =>
            handleUpdate(editingBin.id, payload)
          }
          onCancel={() => {
            if (updateLoading) return;
            setEditingBin(null);
            setUpdateError(null);
          }}
          loading={updateLoading}
          error={updateError}
          initialValue={editingBin}
          mode="edit"
        />
      )}

      <CustomAlert
        open={showDeleteAlert}
        title="Delete Approved BIN"
        message={
          binToDelete
            ? `Are you sure you want to delete BIN ${binToDelete.bin_number}? This action cannot be undone.`
            : "Are you sure you want to delete this BIN?"
        }
        onClose={() => {
          if (deleteLoadingId) return;
          setShowDeleteAlert(false);
          setBinToDelete(null);
        }}
        onConfirm={confirmDelete}
        confirmText={deleteLoadingId ? "Deleting..." : "Delete"}
        cancelText="Cancel"
        closeOnOverlay={false}
      />
    </div>
  );
};

export default BinsList;
