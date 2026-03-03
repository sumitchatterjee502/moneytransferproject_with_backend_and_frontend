"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  CreateExchangePayload,
  exchangeCreate,
  exchangeRateFilters,
  exchangeRateHistoryFilters,
  fetchExchangeRateList,
  fetchExchangeRateHistoryList,
} from "@/lib/api/admin/exchangeRateApi";
import DashboardListing, {
  Column,
} from "../../user-listing/_section/DashboardListing";
import { StatusSelect } from "../../user-listing/_section/SearchBox";
import AddExchange from "./AddExchange";
import FilterForm from "./FilterForm";

type Creator = {
  email: string;
  username: string;
};

type ExchangeRateRow = {
  id: number;
  sourceCurrency: string;
  targetCurrency: string;
  rate: string;
  startDate: string; // or Date if you want to use Date objects
  endDate: string | null; // null if there's no endDate
  isActive: boolean;
  createdBy: number;
  description: string;
  createdAt: string; // or Date if you want to use Date objects
  updatedAt: string; // or Date if you want to use Date objects
  creator: Creator;
};

const ExchangeContainer = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [add, setAdd] = useState(false);
  const [rows, setRows] = useState<ExchangeRateRow[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const { data: session } = useSession();
  const access_token = session?.user?.token as string | undefined;
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [showFilterForm, setShowFilterForm] = useState(false);

  // filters (server-driven)
  const [filters, setFilters] = useState<exchangeRateFilters>({
    // sourceCurrency: "GBP",
    // targetCurrency: "USD",
    page: 1,
    limit: 50,
    // includeHistory: false,
  });

  // filters for history data
  const [historyFilters, setHistoryFilters] =
    useState<exchangeRateHistoryFilters>({
      page: 1,
      limit: 50,
    });

  const setPatch = (patch: Partial<exchangeRateFilters>) =>
    setFilters((p) => ({ ...p, ...patch }));

  const setHistoryPatch = (patch: Partial<exchangeRateHistoryFilters>) =>
    setHistoryFilters((p) => ({ ...p, ...patch }));

  const fetchExchangeRate = useCallback(async () => {
    console.log("Fetching exchange rates with filters:", access_token);

    if (!access_token) return;
    setLoading(true);
    try {
      //const res = await fetchExchangeRateList(access_token, { ...filters });
      const res = isHistoryView
        ? await fetchExchangeRateHistoryList(access_token, {
            ...historyFilters,
          }) // History API
        : await fetchExchangeRateList(access_token, { ...filters }); // Current Exchange Rate API
      const items: ExchangeRateRow[] = res?.responseData?.data || [];
      console.log(res);
      setRows(items);
      setTotal(res?.responseData?.pagination?.totalItems ?? undefined);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [access_token, filters, historyFilters]);

  useEffect(() => {
    fetchExchangeRate();
  }, [fetchExchangeRate]);

  const columns: Column<ExchangeRateRow>[] = [
    // { key: "id", header: "ID" },
    { key: "sourceCurrency", header: "Source Currency" },
    { key: "targetCurrency", header: "Target Currency" },
    {
      key: "rate",
      header: "Exchange Rate",
      render: (t) => (
        <span>
          {Number(t.rate).toFixed(3)}{" "}
          {/* Format the rate to 4 decimal places */}
        </span>
      ),
    },
    {
      key: "startDate",
      header: "Start Date",
      render: (t) => new Date(t.startDate).toLocaleDateString(),
    },
    {
      key: "endDate",
      header: "End Date",
      render: (t) =>
        t.endDate ? new Date(t.endDate).toLocaleDateString() : "N/A",
    },
    {
      key: "isActive",
      header: "Status",
      render: (t) => (t.isActive ? "Active" : "Inactive"),
    },
    {
      key: "createdBy",
      header: "Created By",
      render: (t) => <span>{t.creator.email}</span>, // Access creator.email
    },
    {
      key: "createdAt",
      header: "Created At",
      render: (t) => new Date(t.createdAt).toLocaleString(),
    },
    {
      key: "updatedAt",
      header: "Updated At",
      render: (t) => new Date(t.updatedAt).toLocaleString(),
    },
    {
      key: "description",
      header: "Description",
      render: (t) => <span>{t.description}</span>,
    },
  ];

  const toolbar = (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      {isHistoryView && (
        <button
          type="button"
          className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
          onClick={() => setShowFilterForm(true)} // Show filter form
        >
          Filter
        </button>
      )}

      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => {
          setIsHistoryView((prev) => !prev);
          setHistoryFilters({ page: 1, limit: 50 });
        }} // Toggle between History and Current
      >
        {isHistoryView ? "View Current Rates" : "View History"}
      </button>
      <button
        type="button"
        className="ml-auto px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer"
        onClick={() => setAdd(true)}
      >
        + Add Rate
      </button>
    </div>
  );

  const handleCreate = async (data: CreateExchangePayload) => {
    if (!access_token) return;
    try {
      const res = await exchangeCreate(data, access_token);
      console.log(res);
      await fetchExchangeRate();
      setAdd(false);
    } catch (err) {
      console.log(err);
    }
  };

  const handleFilterApply = (
    sourceCurrency: string,
    targetCurrency: string
  ) => {
    if (isHistoryView) {
      setHistoryPatch({ source: sourceCurrency, target: targetCurrency });
    }
    setShowFilterForm(false); // Close the filter form
  };

  const handleFilterCancel = () => {
    setHistoryFilters({ page: 1, limit: 50 }); // Reset history filters
    setShowFilterForm(false); // Close the filter form
  };

  return (
    <>
      <DashboardListing<ExchangeRateRow>
        title={isHistoryView ? "Exchange Rate History" : "Exchange Rate"}
        columns={columns}
        data={rows}
        total={total}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        toolbar={toolbar}
        emptyMessage="No transactions found"
        onPageChange={(page) => {
          // Update the correct filter based on the view (history or current)
          if (isHistoryView) {
            setHistoryPatch({ page }); // Update historyFilters when history view is active
          } else {
            setPatch({ page }); // Update filters when current exchange rates are shown
          }
        }}
        onLimitChange={(limit) => {
          // Update the correct filter based on the view (history or current)
          if (isHistoryView) {
            setHistoryPatch({ limit, page: 1 }); // Update historyFilters with new limit
          } else {
            setPatch({ limit, page: 1 }); // Update filters with new limit and reset page to 1
          }
        }}
      />

      {add && (
        <AddExchange onSave={handleCreate} onCancel={() => setAdd(false)} />
      )}

      {showFilterForm && (
        <FilterForm onApply={handleFilterApply} onCancel={handleFilterCancel} />
      )}
    </>
  );
};

export default ExchangeContainer;
