"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  CreateBusinessPayload,
  fetchBusinessList,
  businessCreate,
  updateBusiness,
} from "../../../../../lib/api/admin/businessPara";
import { useSession } from "next-auth/react";
import DashboardListing, {
  Column,
} from "../../user-listing/_section/DashboardListing";
import AddBusiness from "./AddBusiness";
import UpdateBusiness from "./UpdateBusiness";
import BusinessDetails from "../../business-details/_section/BusinessDetails";
import { useRouter } from "next/navigation";

export type BusinessRow = {
  id: number;
  parameter: string;
  value: string;
  description: string;
  // "updatedAt": "2025-09-03T09:02:33.000Z"
};

const BusinessContainer = () => {
  const [businessList, setBusinessList] = useState<BusinessRow[]>([]);
  const [add, setAdd] = useState(false);
  const [updateRow, setUpdateRow] = useState<BusinessRow | null>(null);
  const { data: session } = useSession();
  const access_token = session?.user?.token as string | undefined;
  const router = useRouter();
  const fetchBusiness = async () => {
    if (!access_token) return;
    try {
      const res = await fetchBusinessList(access_token);
      console.log(res);
      setBusinessList(res?.responseData);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchBusiness();
  }, [access_token]);

  const handleCreate = async (data: CreateBusinessPayload) => {
    if (!access_token) return;
    try {
      const res = await businessCreate(data, access_token);
      console.log(res);
      await fetchBusiness();
      setAdd(false)
    } catch (err) {
      console.log(err);
    }
  };

  const handleUpdate = async (id: number, data: CreateBusinessPayload) => {
    if (!access_token) return;
    try {
      const res = await updateBusiness(id, data, access_token);
      console.log(res);
      await fetchBusiness();
      setUpdateRow(null)
    } catch (err) {}
  };

  const handleRedirect = (parameter: string) => {
    router.push(`/admin/business-details/${parameter}`);
  };
  const columns: Column<BusinessRow>[] = useMemo(
    () => [
      { key: "id", header: "ID" },
      { key: "parameter", header: "Parameter" },
      { key: "value", header: "value" },
      { key: "description", header: "Description" },
      {
        key: "actions",
        header: "Actions",
        render: (r) => (
          <button
            className="px-4 py-2 rounded-lg bg-[#6634B1] text-white font-medium hover:bg-[#4A2378] transition"
            onClick={(e) => {
              setUpdateRow(r);
            }}
          >
            Update
          </button>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        render: (r) => (
          <button
            className="px-4 py-2 rounded-lg bg-[#6634B1] text-white font-medium hover:bg-[#4A2378] transition"
            onClick={() => handleRedirect(r.parameter)}
          >
            View
          </button>
        ),
      },
    ],
    []
  );

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg  bg-[#5B2E91] text-white"
        onClick={() => setAdd(true)}
      >
        + Add Rate
      </button>
    </div>
  );

  return (
    <>
      <DashboardListing<BusinessRow>
        title="Business"
        columns={columns}
        data={businessList}
        toolbar={toolbar}
      />

      {add && (
        <AddBusiness onSave={handleCreate} onCancel={() => setAdd(false)} />
      )}

      {updateRow && (
        <UpdateBusiness
          row={updateRow}
          onUpdate={(data: any) => handleUpdate(updateRow.id, data)}
          onCancel={() => setUpdateRow(null)}
        />
      )}
    </>
  );
};

export default BusinessContainer;
