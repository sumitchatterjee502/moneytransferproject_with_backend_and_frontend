"use client";
import React, { useEffect, useMemo, useState } from "react";
import { listOfCity, fetchCityList, cityUpdate, deleteCity } from "../../../../../lib/api/admin/moneyTransfer";
import { useSession } from "next-auth/react";
import DashboardListing, { Column } from "../../user-listing/_section/DashboardListing";
import AddCity from "./AddCity";
import UpdateBusiness from "../../business-management/_section/UpdateBusiness";
import UpdateCity from './UpdateCity'
import { TrashIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
export type CityRow = {
  id: number;
  name: string;
  countryCode: string;
  isActive: boolean;
};

const CityList = () => {
  const [city, setCity] = useState<CityRow[]>([]);
  const { data: session, status } = useSession();
  const access_token = session?.user?.token as string | undefined;
  console.log("access check",access_token)
  const [add, setAdd] = useState(false);
  const [fetchCitities, setFetchCities] = useState<CityRow[]>([])
  const [updateRow, setUpdateRow] = useState<CityRow | null>(null);

  const fetchCities = async()=>{
    try{
        const res = await fetchCityList(access_token as string)
        console.log(res)
        setFetchCities(res.responseData)
    }catch(err){
        console.log(err)
    }
  }

  useEffect(()=>{
    if(session?.user?.token){
        fetchCities()
    }
    
  }, [session])

  // 🔹 FIX: accept payload from AddCity
  const handleCreate = async (payload: { name: string; countryCode: string; isActive: boolean }) => {
    if (!access_token) return;
    try {
      console.log("payload", payload);

      const res = await listOfCity(access_token, payload);
      console.log("Cities API Response:", res);

      // Assuming your API returns the updated list
      setCity(res?.data?.responseData || []);

      setAdd(false); // close modal after saving
      await fetchCities()
    } catch (err) {
      console.error("Error creating city:", err);
    }
  };

 const handleUpdate = async (id: number, data: CityRow) => {
    if (!access_token) return;
    try {
      const res = await cityUpdate(access_token, id, data, );
      console.log(res);
      await fetchCities();
      setUpdateRow(null)
    } catch (err) {
      console.log
    }
  };

const handleDelete = async (id: number) => {
    console.log("check delete",session?.user?.token,"    ",id)
  if (!session?.user?.token) return;
  try {
    const res = await deleteCity(session?.user?.token, id);
    console.log(res);
    // setFetchCities(prev => prev.filter(city => city.id !== id));
    await fetchCities()
  } catch (err) {
    console.log(err);
  }
};

const columns: Column<CityRow>[] = useMemo(
  () => [
    { key: "id", header: "ID" },
    { key: "name", header: "City Name" },
    { key: "countryCode", header: "Country Code" },
    {
      key: "isActive",
      header: "Status",
      render: (row) => (row.isActive ? "Active" : "Inactive"), // 🔹 render as Active/Inactive
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex">
          <PencilSquareIcon
            className="w-6 h-6 text-green-600 cursor-pointer"
            onClick={() => setUpdateRow(r)}
          />
          <TrashIcon
            className="w-6 h-6 text-red-600 cursor-pointer"
            onClick={() => handleDelete(r.id)}
          />

        </div>
      ),
    },
   
  ],
  []
);


  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => setAdd(true)}
      >
        + Add City
      </button>
    </div>
  );

  return (
    <>
      <DashboardListing<CityRow>
        title="Cities"
        columns={columns}
        data={fetchCitities}
        toolbar={toolbar}
      />

      {add && (
        <AddCity
          onSave={handleCreate} 
          onCancel={() => setAdd(false)}
        />
      )}

      {updateRow && (
        <UpdateCity
          row={updateRow}
          onUpdate={(data: any) => handleUpdate(updateRow.id, data)}
          onCancel={() => setUpdateRow(null)}
        />
      )}
    </>
  );
};

export default CityList;
