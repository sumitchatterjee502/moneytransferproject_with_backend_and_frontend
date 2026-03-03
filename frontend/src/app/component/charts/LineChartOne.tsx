// "use client";
// import React from "react";
// import {
//   Chart as ChartJS,
//   CategoryScale, LinearScale, PointElement, LineElement,
//   Title, Tooltip, Legend, Filler,
// } from "chart.js";
// import { Line } from "react-chartjs-2";

// ChartJS.register(
//   CategoryScale, LinearScale, PointElement, LineElement,
//   Title, Tooltip, Legend, Filler
// );

// type Props = {
//   stats: { totalUsers: number; totalTransactions: number } | null;
//   loading?: boolean;
//   userType?: string;
// };

// export default function LineChartOne({ stats, userType }: Props) {
//   const labels = ["Feb", "Mar", "Apr", "May", "Jun"];
//   const users = stats?.totalUsers ?? 0;
//   const txns = stats?.totalTransactions ?? 0;

//   // Datasets based on role
//   const datasets = [
//         {
//           label: "Customers",
//           data: [20, 45, 60, 80, 90], // replace with labels.map(() => users)
//           fill: true,
//           backgroundColor: "rgba(220, 196, 255, 0.25)",
//           borderColor: "rgba(220, 196, 255, 1)",
//           borderWidth: 2,
//           tension: 0.4,
//           pointBackgroundColor: "rgba(220, 196, 255, 1)",
//           pointBorderColor: "#fff",
//           pointBorderWidth: 2,
//           pointRadius: 4,
//           pointHoverRadius: 6,
//         },
//           {
//             label: "Transactions",
//             data: [15, 35, 45, 70, 15], // replace with labels.map(() => txns) if dynamic
//             fill: true,
//             backgroundColor: "rgba(102, 52, 177, 0.2)",
//             borderColor: "rgba(102, 52, 177, 1)",
//             borderWidth: 2,
//             tension: 0.4,
//             pointBackgroundColor: "rgba(102, 52, 177, 1)",
//             pointBorderColor: "#fff",
//             pointBorderWidth: 2,
//             pointRadius: 4,
//             pointHoverRadius: 6,
//           },
//         ];
      

//   const data = { labels, datasets };

//   const options = {
//     responsive: true,
//     maintainAspectRatio: false,
//     plugins: { legend: { display: true }, tooltip: { enabled: true } },
//     scales: {
//       x: { grid: { display: false }, ticks: { autoSkip: false }, title: { display: true, text: labels }},
//       y: { grid: { color: "#EAEAF4" }, beginAtZero: true, min: 0, ticks: { stepSize: 20, precision: 0 } },
//     },
//   } as const;

//   return (
//     <div className="max-w-full overflow-x-auto custom-scrollbar">
//       <div className="min-w-[400px] h-[310px]">
//         <Line data={data} options={options} />
//       </div>
//     </div>
//   );
// }


"use client";
import React, { useEffect, useState, useMemo } from "react";
import { useSession } from "next-auth/react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import {
  fetchMonthlyTransactionDetails,
  fetchMonthlyDetails,
} from "@/lib/api/admin/fetchMonthlyTransactionDetails";
 
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);
 
type Props = {
  stats: { totalUsers: number; totalTransactions: number } | null;
  loading?: boolean;
  userType?: string;
};
 
type UsersItem = {
  month: number;   // 1..12
  year: number;
  count: number;
  cumulativeCount: number;
};
 
type TxItem = {
  month: number;   // 1..12
  year: number;
  counts: {
    Pending: number;
    Completed: number;
    Failed: number;
    Refund: number;
  };
};
 
type FilterType = "all" | "year" | "month" | "month-to-month" | "year-to-year";
 
export default function LineChartOne({ stats, userType }: Props) {
  const { data: session } = useSession();
 
  // Try common token locations
  const token =
    (session as any)?.user?.token ||
    (session as any)?.accessToken ||
    (session as any)?.user?.accessToken ||
    "";
 
  const [chartData, setChartData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rawData, setRawData] = useState<{
    usersList: UsersItem[];
    txList: TxItem[];
    allYears: number[];
  } | null>(null);
 
  // Filter states
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedYear, setSelectedYear] = useState<number | "">("");
  const [selectedMonth, setSelectedMonth] = useState<number | "">("");
  const [startMonth, setStartMonth] = useState<number | "">("");
  const [endMonth, setEndMonth] = useState<number | "">("");
  const [startYear, setStartYear] = useState<number | "">("");
  const [endYear, setEndYear] = useState<number | "">("");
 
  // Fetch raw data
  useEffect(() => {
    const fetchBoth = async () => {
      try {
        setLoading(true);
 
        const [usersRes, txRes] = await Promise.all([
          fetchMonthlyDetails(token),            // /admin/dashboard/monthly-users-counts
          fetchMonthlyTransactionDetails(token), // /api/admin/monthly-transactions
        ]);
 
        const usersList: UsersItem[] = Array.isArray(usersRes?.responseData)
          ? usersRes.responseData
          : [];
        const txList: TxItem[] = Array.isArray(txRes?.responseData)
          ? txRes.responseData
          : [];
 
        const years = [
          ...new Set<number>([
            ...usersList.map((u) => u.year),
            ...txList.map((t) => t.year),
          ]),
        ].sort((a, b) => b - a); // Sort descending
 
        setRawData({ usersList, txList, allYears: years });
      } catch (e) {
        console.error("Error fetching chart data:", e);
        setRawData(null);
      } finally {
        setLoading(false);
      }
    };
 
    if (token) {
      fetchBoth();
    } else {
      setLoading(false);
    }
  }, [token]);
 
  // Process and filter data based on filterType
  useEffect(() => {
    if (!rawData) {
      setChartData(null);
      return;
    }
 
    const { usersList, txList, allYears } = rawData;
 
    let filteredUsers: UsersItem[] = [];
    let filteredTx: TxItem[] = [];
    let labels: string[] = [];
    let months: number[] = [];
    let yearRange: number[] = [];
 
    switch (filterType) {
      case "all": {
        // Show latest year, all months
        const targetYear = allYears.length ? allYears[0] : new Date().getFullYear();
        months = Array.from({ length: 12 }, (_, i) => i + 1);
        labels = months.map((m) =>
          new Date(targetYear, m - 1, 1).toLocaleString("default", { month: "short" })
        );
        filteredUsers = usersList.filter((u) => u.year === targetYear);
        filteredTx = txList.filter((t) => t.year === targetYear);
        break;
      }
 
      case "year": {
        // Show selected year, all months
        if (!selectedYear) {
          setChartData(null);
          return;
        }
        months = Array.from({ length: 12 }, (_, i) => i + 1);
        labels = months.map((m) =>
          new Date(selectedYear, m - 1, 1).toLocaleString("default", { month: "short" })
        );
        filteredUsers = usersList.filter((u) => u.year === selectedYear);
        filteredTx = txList.filter((t) => t.year === selectedYear);
        break;
      }
 
      case "month": {
        // Show selected month across all years or specific year
        if (!selectedMonth) {
          setChartData(null);
          return;
        }
        const targetYear = selectedYear || allYears[0] || new Date().getFullYear();
        months = [selectedMonth];
        labels = [
          new Date(targetYear, selectedMonth - 1, 1).toLocaleString("default", {
            month: "short",
            year: "numeric",
          }),
        ];
        filteredUsers = usersList.filter(
          (u) => u.year === targetYear && u.month === selectedMonth
        );
        filteredTx = txList.filter((t) => t.year === targetYear && t.month === selectedMonth);
        break;
      }
 
      case "month-to-month": {
        // Show range of months within a year
        if (!startMonth || !endMonth || !selectedYear) {
          setChartData(null);
          return;
        }
        const start = Math.min(startMonth, endMonth);
        const end = Math.max(startMonth, endMonth);
        months = Array.from({ length: end - start + 1 }, (_, i) => start + i);
        labels = months.map((m) =>
          new Date(selectedYear, m - 1, 1).toLocaleString("default", { month: "short" })
        );
        filteredUsers = usersList.filter(
          (u) => u.year === selectedYear && u.month >= start && u.month <= end
        );
        filteredTx = txList.filter(
          (t) => t.year === selectedYear && t.month >= start && t.month <= end
        );
        break;
      }
 
      case "year-to-year": {
        // Show all months for each year in range
        if (!startYear || !endYear) {
          setChartData(null);
          return;
        }
        const start = Math.min(startYear, endYear);
        const end = Math.max(startYear, endYear);
        yearRange = Array.from({ length: end - start + 1 }, (_, i) => start + i);
       
        // Create labels: "Jan 2023", "Feb 2023", ..., "Dec 2023", "Jan 2024", ...
        labels = [];
        months = [];
        yearRange.forEach((year) => {
          for (let m = 1; m <= 12; m++) {
            months.push(m);
            labels.push(
              new Date(year, m - 1, 1).toLocaleString("default", {
                month: "short",
                year: "numeric",
              })
            );
          }
        });
 
        filteredUsers = usersList.filter(
          (u) => u.year >= start && u.year <= end
        );
        filteredTx = txList.filter((t) => t.year >= start && t.year <= end);
        break;
      }
    }
 
    // Build data maps
    const usersByKey = new Map<string, number>();
    filteredUsers.forEach((u) => {
      const key = filterType === "year-to-year"
        ? `${u.year}-${u.month}`
        : String(u.month);
      usersByKey.set(key, Number(u.cumulativeCount || 0));
    });
 
    const txByKey = new Map<string, number>();
    filteredTx.forEach((t) => {
      const key = filterType === "year-to-year"
        ? `${t.year}-${t.month}`
        : String(t.month);
      const total =
        Number(t.counts?.Pending || 0) +
        Number(t.counts?.Completed || 0) +
        Number(t.counts?.Failed || 0) +
        Number(t.counts?.Refund || 0);
      txByKey.set(key, total);
    });
 
    // Build series
    const usersSeries = months.map((m, idx) => {
      let key: string;
      if (filterType === "year-to-year" && yearRange.length > 0) {
        const year = yearRange[Math.floor(idx / 12)];
        key = `${year}-${m}`;
      } else {
        key = String(m);
      }
      return usersByKey.get(key) ?? 0;
    });
 
    const txSeries = months.map((m, idx) => {
      let key: string;
      if (filterType === "year-to-year" && yearRange.length > 0) {
        const year = yearRange[Math.floor(idx / 12)];
        key = `${year}-${m}`;
      } else {
        key = String(m);
      }
      return txByKey.get(key) ?? 0;
    });
 
    const maxVal = Math.max(...usersSeries, ...txSeries, 0);
    const suggestedMax = maxVal <= 10 ? 10 : undefined;
 
    setChartData({
      labels,
      datasets: [
        {
          label: "Customers (cumulative)",
          data: usersSeries,
          fill: true,
          backgroundColor: "rgba(102, 52, 177, 0.2)",
          borderColor: "rgba(102, 52, 177, 1)",
          borderWidth: 2,
          tension: 0.4,
          pointBackgroundColor: "rgba(102, 52, 177, 1)",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          order: 1,
        },
        {
          label: "Transactions (total)",
          data: txSeries,
          fill: true,
          backgroundColor: "rgba(0, 163, 255, 0.2)",
          borderColor: "rgba(0, 163, 255, 1)",
          borderWidth: 2,
          tension: 0.4,
          pointBackgroundColor: "rgba(0, 163, 255, 1)",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          order: 2,
        },
      ],
      _meta: { suggestedMax },
    });
  }, [rawData, filterType, selectedYear, selectedMonth, startMonth, endMonth, startYear, endYear]);
 
  // Keep hooks order stable
  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: "top" as const },
        tooltip: { enabled: true },
        title: {
          display: true,
          // text: chartData?._meta?.targetYear
          //   ? `Monthly Overview • ${chartData._meta.targetYear}`
          //   : "Monthly Overview",
        },
      },
      scales: {
        x: {
          grid: { display: false },
          title: { display: true, text: "Months" },
          ticks: {
            autoSkip: false, // show all 12 months
            maxRotation: 0,
            minRotation: 0,
          },
        },
        y: {
          grid: { color: "#EAEAF4" },
          beginAtZero: true,
          ticks: { precision: 0 },
          suggestedMax: chartData?._meta?.suggestedMax,
         // title: { display: true, text: "Count" },
        },
      },
    }),
    [chartData]
  );
 
  const monthOptions = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];
 
  return (
    <div className="w-full">
      {/* Filter Controls */}
      <div className="mb-4 flex flex-wrap gap-3 items-center p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Filter:</label>
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value as FilterType);
              // Reset filter values when changing filter type
              setSelectedYear("");
              setSelectedMonth("");
              setStartMonth("");
              setEndMonth("");
              setStartYear("");
              setEndYear("");
            }}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="all">All (Latest Year)</option>
            <option value="year">By Year</option>
            <option value="month">By Month</option>
            <option value="month-to-month">Month to Month</option>
            <option value="year-to-year">Year to Year</option>
          </select>
        </div>
 
        {/* Year filter (for year, month, month-to-month) */}
        {(filterType === "year" || filterType === "month" || filterType === "month-to-month") && (
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Year:</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : "")}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select Year</option>
              {rawData?.allYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        )}
 
        {/* Single month filter */}
        {filterType === "month" && (
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value ? Number(e.target.value) : "")}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select Month</option>
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
 
        {/* Month range filter */}
        {filterType === "month-to-month" && (
          <>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">From:</label>
              <select
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value ? Number(e.target.value) : "")}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Start Month</option>
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">To:</label>
              <select
                value={endMonth}
                onChange={(e) => setEndMonth(e.target.value ? Number(e.target.value) : "")}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="">End Month</option>
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
 
        {/* Year range filter */}
        {filterType === "year-to-year" && (
          <>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">From:</label>
              <select
                value={startYear}
                onChange={(e) => setStartYear(e.target.value ? Number(e.target.value) : "")}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Start Year</option>
                {rawData?.allYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">To:</label>
              <select
                value={endYear}
                onChange={(e) => setEndYear(e.target.value ? Number(e.target.value) : "")}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value="">End Year</option>
                {rawData?.allYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>
 
      {/* Chart */}
      <div className="max-w-full overflow-x-auto custom-scrollbar">
        <div className="min-w-[500px] h-[310px]">
          {loading ? (
            <div className="flex items-center justify-center h-full">Loading...</div>
          ) : chartData ? (
            <Line data={chartData} options={options} />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No Data Available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}