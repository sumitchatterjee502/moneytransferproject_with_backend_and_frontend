'use client';
import React, { useEffect, useMemo, useState } from "react";
import DashboardListing, { Column } from "../../user-listing/_section/DashboardListing";
import { useSession } from "next-auth/react";
import AddPurpose from "./AddPurpose";
import UpdatePurpose from "./UpdatePurpose";
import { createPurpose, fetchPurposeList, deletePurpose, purposeUpdate } from "../../../../../lib/api/admin/moneyTransfer";
import { TrashIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
export type PurposeRow = {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
};
export type SaveResult = {
  error: boolean;
  message?: string;
  responseData?: any;
  status?: boolean;
};
const PurposeList = () => {
  const { data: session } = useSession();
  const access_token = session?.user?.token as string | undefined;

  const [purposes, setPurposes] = useState<PurposeRow[]>([]);
  const [add, setAdd] = useState(false);
  const [updateRow, setUpdateRow] = useState<PurposeRow | null>(null);

  const fetchAllPurposes = async () => {
    if (!access_token) return;
    try {
      const res = await fetchPurposeList(access_token);
      setPurposes(res?.responseData || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (access_token) fetchAllPurposes();
  }, [access_token]);



  const handleCreate = async (
    payload: { name: string; description: string; isActive: boolean }
  ): Promise<SaveResult> => {
    if (!access_token) {
      return { error: true, message: "Missing auth token" };
    }

    try {
      // Call your API helper
      const apiRes: any = await createPurpose(access_token, payload);

      // Normalize status/error from various helpers (fetch/axios/custom)
      const status: number =
        apiRes?.status ??
        apiRes?.code ??
        (apiRes?.error ? true : false); // default mapping if no status provided

      const isError = Boolean(apiRes?.error);

      return {
        error: isError,
        message: apiRes?.message || (isError ? "Failed to create purpose" : "Created successfully"),
        responseData: apiRes?.responseData,
        // status,
      };
    } catch (err: any) {
      console.log(err)
      //   err?.status ?? err?.statusCode ?? err?.response?.status ?? 0;
      const message = err ?? "Network/Server error"
      // err?.data?.message ?? err?.response?.data?.message ?? err?.message ?? "Network/Server error";
      return { error: true, message };

    } finally {
      // ✅ Always refresh the list after Save is clicked (success OR error)
      await fetchAllPurposes();
      // Do NOT close the modal here—AddPurpose already calls onCancel() itself.
    }
  };


  const handleUpdate = async (id: number, data: PurposeRow) => {
    if (!access_token) return;
    try {
      const res = await purposeUpdate(access_token, id, data);
      console.log("Updated Purpose:", res);
      setUpdateRow(null);
      await fetchAllPurposes();
    } catch (err) {
      console.log(err);
    }
  };


  const handleDelete = async (id: number, token: string) => {
    console.log("cl;icked")
    // if (!access_token) return;
    try {
      const res = await deletePurpose(token, id);
      console.log("Deleted Purpose:", res);
      setPurposes(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const columns: Column<PurposeRow>[] = useMemo(() => [
    { key: "id", header: "ID" },
    { key: "name", header: "Name" },
    { key: "description", header: "Description" },
    { key: "isActive", header: "Status", render: (row) => (row.isActive ? "Active" : "Inactive") },
    {
      key: "actionsUpdate",
      header: "Actions",
      render: (r) => (
        <div className="flex">
          <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => setUpdateRow(r)}
          />
          <TrashIcon
            className="w-6 h-6 text-red-600 cursor-pointer"
            onClick={() => handleDelete(r.id, access_token as string)}
          />

        </div>
      ),
    },

  ], [access_token]);


  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => setAdd(true)}
      >
        + Add Purpose
      </button>
    </div>
  );

  return (
    <>
      <DashboardListing<PurposeRow>
        title="Purposes"
        columns={columns}
        data={purposes}
        toolbar={toolbar}
      />

      {add && (
        <AddPurpose
          onSave={handleCreate}
          onCancel={() => setAdd(false)}
        />
      )}

      {updateRow && (
        <UpdatePurpose
          row={updateRow}
          onUpdate={(data: any) => handleUpdate(updateRow.id, data)}
          onCancel={() => setUpdateRow(null)}
        />
      )}
    </>
  );
};

export default PurposeList;
