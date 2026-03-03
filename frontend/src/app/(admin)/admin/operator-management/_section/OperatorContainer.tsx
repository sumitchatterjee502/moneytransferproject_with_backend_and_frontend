// src/app/(admin)/admin/operators/_section/OperatorContainer.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardListing, { type Column } from "../../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../../user-listing/_section/SearchBox";
import {
  fetchOperators,
  createOperator,
  type OperatorFilters,
  type CreateOperatorPayload,
  deleteOperator,
  type DeletePayload,
  exportAllOperator,
} from "@/lib/api/admin/operator";
import AddForm from "../../user-listing/_section/AddForm";
import { TrashIcon } from "@heroicons/react/24/outline";
import CustomAlert from "../../../../component/common/CustomAlert";
import { useRouter } from "next/navigation";
import { setAdminUserStatus } from "@/lib/api/admin/users";
type OperatorRow = {
  id: number;
  userId: string;
  username: string;
  email: string;
  mobile: string;
  isuseractive: number;
  createdAt: string;
  loginDetails?: { isloginactive: number };
};

export interface User {
  userId: string;
  username: string;
  email: string;
  mobile: string;
  isuseractive: number;
  createdAt: string;
}

export default function OperatorContainer() {
  const { data: session } = useSession();
  const token = (session?.user as any)?.token as string | undefined;
  const router = useRouter();
  // table state
  const [rows, setRows] = useState<OperatorRow[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  // filters (server driven)
  const [filters, setFilters] = useState<OperatorFilters>({
    page: 1,
    limit: 10
  });
  const setPatch = (patch: Partial<OperatorFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  // local UI state
  const [searchText, setSearchText] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState<string>("Alert");
  const [alertMessage, setAlertMessage] = useState<string>("");
  const [alertConfirm, setAlertConfirm] = useState<(() => void) | undefined>(undefined);

  const openInfo = (message: string, title = "Info") => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertConfirm(undefined);
    setAlertOpen(true);
  };

  const openConfirm = (message: string, onConfirm: () => void, title = "Confirm") => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertConfirm(() => onConfirm);
    setAlertOpen(true);
  };

  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetchOperators(token, { ...filters });
      setRows(res?.responseData?.operators ?? []);
      setTotal(res?.responseData?.total ?? undefined);
    } catch (e) {
      console.error("Failed to fetch operators", e);
      openInfo("Failed to fetch operators.", "Error");
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleCreate = async (data: CreateOperatorPayload) => {
    if (!token) {
      openInfo("You are not authenticated.", "Error");
      return;
    }
    try {
      const resp = await createOperator(token, data);
      openInfo(resp?.message || (resp?.error ? "Failed to create operator" : "Operator created"), "Create Operator");
      setShowAdd(false);
      await fetchList();
    } catch (e: any) {
      console.error("Create operator error:", e?.response?.data || e);
      openInfo(e?.response?.data?.message || "Something went wrong", "Error");
    }
  };

  const handleDelete = async (operatorId: string) => {
    if (!token) {
      openInfo("You are not authenticated.", "Error");
      return;
    }
    try {
      const payload: DeletePayload = { operatorId };
      const res = await deleteOperator(token, payload);
      if (!res.error) {
        openInfo("Operator deleted successfully!", "Deleted");
        await fetchList();
      } else {
        openInfo(res.message || "Failed to delete operator", "Error");
      }
    } catch (err: any) {
      console.error("Delete error:", err?.response?.data || err?.message);
      openInfo("Something went wrong while deleting operator", "Error");
    }
  };

  const confirmDelete = (row: OperatorRow) => {
    openConfirm(
      `Are you sure you want to delete operator "${row.username}" (ID: ${row.userId})?`,
      () => handleDelete(row.userId),
      "Delete Operator"
    );
  };

  // export Operator
  const handleOperatorExport = async () => {
    if (!token) {
      openInfo("You are not authenticated.", "Error");
      return;
    }
    try {
      const res = await exportAllOperator(token);

      // Normalise to Blob
      let blob: Blob;
      if (res instanceof Blob) {
        blob = res;
      } else if (res instanceof ArrayBuffer) {
        blob = new Blob([res], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      } else if (res?.data) {
        blob = new Blob([res.data], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      } else {
        blob = new Blob([res], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // Use .xlsx; if your API actually returns CSV, rename to .csv
      a.download = "operators.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 250);

      openInfo("Your operator list has been exported.", "Export");
    } catch (err) {
      console.error("Export error:", err);
      openInfo("Failed to export operators.", "Error");
    }
  };

  /* ------------ Actions: Status, Edit, Delete ------------ */

  const handleToggleStatus = async (user: User) => {
    if (!token) return;
    try {
      const next = user.isuseractive ? 0 : 1;
      await setAdminUserStatus(token, {
        userId: user.userId,
        isuseractive: next as 0 | 1,
      });
      await fetchList();
    } catch (e) {
      console.error("Status update failed", e);
    }
  };

  const columns: Column<OperatorRow>[] = useMemo(
    () => [
      { key: "userId", header: "User ID" },
      { key: "username", header: "Name" },
      { key: "email", header: "Email", widthClass: "min-w-64" },
      { key: "mobile", header: "Mobile" },
      {
        key: "isuseractive",
        header: "Status",
        render: (r) =>
          r.isuseractive ? (
            <span className="text-green-600 font-medium">Active</span>
          ) : (
            <span className="text-red-600 font-medium">Inactive</span>
          ),
      },
      {
        key: "createdAt",
        header: "Created At",
        render: (r) => new Date(r.createdAt).toLocaleString(),
        widthClass: "min-w-48",
      },
      {
        key: "actions",
        header: "Actions",
        render: (r) => (
          <div className="flex items-center gap-2">
            <button
                onClick={() => handleToggleStatus(r)}
                title={r.isuseractive ? "Deactivate" : "Activate"}
                className={`cursor-pointer relative w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${
                  r.isuseractive ? "bg-[#6634B1]" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute left-1 w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                    r.isuseractive ? "translate-x-6" : ""
                  }`}
                />
                <span className="sr-only">
                  {r.isuseractive ? "Active" : "Inactive"}
                </span>
              </button>
            <button
              type="button"
              className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white cursor-pointer"
              onClick={() => router.push(`/admin/listing-details/${r.userId}?from=operator-management`)}
            >
              View
            </button>
            {/* <button
              type="button"
              title="Delete"
              className="p-1 rounded hover:bg-red-50"
              onClick={() => confirmDelete(r)}
            >
              <TrashIcon className="w-6 h-6 text-red-600" />
            </button> */}
          </div>
        ),
      },
    ],
    // include confirmDelete in deps so it doesn't capture stale closures
    [confirmDelete]
  );

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <SearchBox
        value={searchText}
        onChange={setSearchText}
        onSubmit={(v) => setPatch({ keyword: v || undefined, page: 1 })}
        placeholder="Search operator…"
      />
      <StatusSelect
        value={filters.status}
        onChange={(v) => setPatch({ status: v, page: 1 })}
        options={[
          { label: "All", value: undefined },
          { label: "Active", value: 1 },
          { label: "Inactive", value: 0 },
        ]}
      />
      <button
        type="button"
        className="md:ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white"
        onClick={() => setShowAdd(true)}
      >
        + Add Operator
      </button>
      <button
        type="button"
        className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white"
        onClick={handleOperatorExport}
      >
        Export
      </button>
    </div>
  );

  return (
    <>
      <DashboardListing<OperatorRow>
        title="Operators"
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        emptyMessage="No operators found"
        toolbar={toolbar}
        onPageChange={(page) => setPatch({ page })}
        onLimitChange={(limit) => setPatch({ limit, page: 1 })}
      />

      {showAdd && (
        <AddForm onSave={handleCreate} onCancel={() => setShowAdd(false)} />
      )}

      <CustomAlert
        open={alertOpen}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertOpen(false)}
        onConfirm={alertConfirm}
        confirmText={alertConfirm ? "Yes" : "OK"}
        cancelText="No"
      />
    </>
  );
}
