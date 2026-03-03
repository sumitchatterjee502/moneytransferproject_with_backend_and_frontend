"use client";
import React, { useState, useEffect, useCallback } from "react";
import DashboardListing, {
  Column,
} from "../user-listing/_section/DashboardListing";
import { SearchBox, StatusSelect } from "../user-listing/_section/SearchBox";
import { useSession } from "next-auth/react";
import ConfirmationModal from "../../../(admin)/admin/user-listing/_section/ConfirmationModal";
import SuccessModal from "../../admin/user-listing/_section/SuccessModal";
import {
  fetchAdminUsers,
  AdminUserFilters,
  updateAdminUser,
  deleteAdminUser,
  setAdminUserStatus,
  exportAllCustomer,
} from "@/lib/api/admin/users";
import AddForm from "../user-listing/_section/AddForm";
import EditForm from "../user-listing/_section/EditForm";
import { TrashIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { createNextState } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
export interface User {
  id: number;
  userId: string;
  username: string;
  email: string;
  mobile: string;
  usertype: string;
  isemailverified: number;
  isuseractive: number;
  isloginactive: number;
  createdAt: string;
}

export default function Customer() {
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;
  const role = session?.user?.usertype as string | undefined;
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const router = useRouter();
  // server-driven state
  const [rows, setRows] = useState<User[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  // query state that drives fetches
  const [filters, setFilters] = useState<AdminUserFilters>({
    status: undefined,
    keyword: "",
    page: 1,
    limit: 10,
  });
  const setPatch = (patch: Partial<AdminUserFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  // toolbar local state
  const [searchText, setSearchText] = useState("");

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const fetchList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const payload: AdminUserFilters = {
        ...filters,
        startDate,
        endDate,
      };
      const res = await fetchAdminUsers(token, payload);
      const users: User[] = res?.responseData?.users || [];
      setRows(users);
      setTotal(res?.responseData?.total ?? undefined);
    } catch (e) {
      console.error("Failed to fetch users", e);
    } finally {
      setLoading(false);
    }
  }, [token, filters, startDate, endDate]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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

  const handleDelete = (user: User) => {
    setUserToDelete(user);
    setIsModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!token || !userToDelete) return;
    try {
      const res = await deleteAdminUser(token, userToDelete.userId);
      console.log("deleteAdminUser", res);
      if (res.status === "404") {
        toast.error(res.msg || "User not found");
      } else {
        setShowDeleteSuccess(true);
      }
      await fetchList();
    } catch (e) {
      console.error("Delete failed", e);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
  };
  const handleSave = async (formData: {
    firstName: string;
    lastName: string;
    email: string;
    mobile: string;
    password?: string;
    countryCode: string;
  }) => {
    if (!token || !editingUser) return;
    try {
      await updateAdminUser(token, editingUser.userId, {
        ...formData,
        password: formData.password || "Admin#123",
      });
      setEditingUser(null);
      await fetchList();
    } catch (e) {
      console.error("Update failed", e);
    }
  };
  const handleCustomerExport = async () => {
    if (!token) return;
    const res = await exportAllCustomer(token);

    const blob = new Blob([res], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "Customers.csv"; // file name
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleView = (id: string) => {
    console.log("clicked");
    router.push(`/admin/listing-details/${id}?from=customers`);
  };

  /* ------------ Columns (include Actions) ------------ */
  const columns: Column<User>[] = [
    { key: "userId", header: "User ID" },
    { key: "username", header: "Name" },
    { key: "email", header: "Email", widthClass: "min-w-64" },
    { key: "mobile", header: "Mobile" },
    { key: "usertype", header: "User Type" },
    {
      key: "isuseractive",
      header: "Status",
      render: (u) => (
        <span
          className={
            u.isuseractive
              ? "text-green-600 font-medium"
              : "text-red-600 font-medium"
          }
        >
          {u.isuseractive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created At",
      render: (u) => new Date(u.createdAt).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "Actions",
      className: "whitespace-nowrap",
      render: (u) => (
        <div className="flex gap-2 justify-between">
          {role === "ADMIN" && (
            <>
              <button
                onClick={() => handleToggleStatus(u)}
                title={u.isuseractive ? "Deactivate" : "Activate"}
                className={`cursor-pointer relative w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${
                  u.isuseractive ? "bg-[#6634B1]" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute left-1 w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                    u.isuseractive ? "translate-x-6" : ""
                  }`}
                />
                <span className="sr-only">
                  {u.isuseractive ? "Active" : "Inactive"}
                </span>
              </button>

              <PencilSquareIcon
                className="w-6 h-6 text-green-600 cursor-pointer"
                onClick={() => handleEdit(u)}
              />
              {/* <TrashIcon
                onClick={() => handleDelete(u)}
                className="w-6 h-6 text-red-600 cursor-pointer"
              /> */}
            </>
          )}
          <button
            className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white cursor-pointer"
            onClick={() => handleView(u.userId)}
          >
            View
          </button>
        </div>
      ),
    },
  ];

  /* ------------ Toolbar ------------ */
  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <SearchBox
        value={searchText}
        onChange={setSearchText}
        onSubmit={(v) => setPatch({ keyword: v.trim(), page: 1 })}
        placeholder="Search email/name…"
      />
      {/* status: undefined=All, 1=Active, 0=Inactive */}
      <StatusSelect
        value={filters.status as any}
        onChange={(v) => setPatch({ status: v, page: 1 })}
      />
      {/* Start Date Picker */}
      <input
        type="date"
        value={startDate}
        onChange={(e) => {
          setStartDate(e.target.value);
          setPatch({ page: 1 });
        }}
        className="p-2 border rounded-md"
      />

      {/* End Date Picker */}
      <input
        type="date"
        value={endDate}
        onChange={(e) => {
          setEndDate(e.target.value);
          setPatch({ page: 1 });
        }}
        className="p-2 border rounded-md"
      />

      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white cursor-pointer"
        onClick={handleCustomerExport}
      >
        Export
      </button>
    </div>
  );

  return (
    <>
      <DashboardListing<User>
        title="Customer List"
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        emptyMessage="No users found"
        toolbar={toolbar}
        onPageChange={(page) => setPatch({ page })}
        onLimitChange={(limit) => setPatch({ limit, page: 1 })}
      />
      {editingUser && (
        <EditForm
          user={editingUser}
          onSave={handleSave}
          onCancel={() => setEditingUser(null)}
        />
      )}
      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={confirmDelete}
        user={userToDelete!} // Safe to force unwrap since `userToDelete` is guaranteed to be set when the modal opens
      />
      {showDeleteSuccess && (
        <SuccessModal
          isOpen={showDeleteSuccess}
          onClose={() => setShowDeleteSuccess(false)}
        />
      )}

      {/* {showAdd && (
        <AddForm
          onSave={handleCreate as any}  // cast if your AddForm props type differs
          onCancel={() => setShowAdd(false)}
        />
      )} */}
    </>
  );
}
