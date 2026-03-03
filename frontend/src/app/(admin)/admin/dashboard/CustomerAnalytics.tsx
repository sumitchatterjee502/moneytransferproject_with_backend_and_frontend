import React, { useEffect } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

import { useSession } from "next-auth/react";
import { fetchMonthlyDetails } from "@/lib/api/admin/fetchMonthlyTransactionDetails";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type TransactionCounts = {
  Pending: number;
  Completed: number;
  Failed: number;
  Refund: number;
};

type MonthlyTransaction = {
  month: number;
  year: number;
  counts: TransactionCounts;
};

const CustomerAnalytics = () => {
  const [responseData, setResponseData] = React.useState<MonthlyTransaction[]>([]);
  const { data: session } = useSession();
  const token = session?.user?.token as string | undefined;

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const res = await fetchMonthlyDetails(token);
        console.log("res", res);
        setResponseData(res.responseData || []);
      } catch (e) {
        setResponseData([]);
      }
    })();
  }, [token]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const barData = {
    labels: responseData.map(d => monthNames[d.month - 1]),
    datasets: [
      {
        label: "Customers",
        data: responseData.map(d => d.count),
        backgroundColor: "#6634b1",
        borderRadius: 8,
        barThickness: 24,
      },
    //   {
    //     label: "Completed",
    //     data: responseData.map(d => d.counts.Completed),
    //     backgroundColor: "#6634b1",
    //     borderRadius: 8,
    //     barThickness: 24,
    //   },
    //   {
    //     label: "Failed",
    //     data: responseData.map(d => d.counts.Failed),
    //     backgroundColor: "#c2b6d5",
    //     borderRadius: 8,
    //     barThickness: 24,
    //   },
    //   {
    //     label: "Refund",
    //     data: responseData.map(d => d.counts.Refund),
    //     backgroundColor: "#DCC4FF",
    //     borderRadius: 8,
    //     barThickness: 24,
    //   },
    ],
  };

  const barOptions = {
    responsive: true,
    plugins: {
      legend: { display: true, position: "top" as const },
      title: { display: false },
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: "#EFEFF6" }, beginAtZero: true },
    },
  };

  // Set width and height for the Bar canvas
  const barWidth = 400; // right - left
  const barHeight = 310; // bottom - top

  console.log(responseData);

  return (
    <div className="bg-white rounded-2xl border border-[#EFEFF6] p-5">
      <div className="text-[20px] font-medium text-[#6634B1] mb-4">
      Customers Details
      </div>
      <div className="min-w-[300px] h-auto">
        <Bar 
          data={barData} 
          options={barOptions} 
          //width={barWidth} 
          //height={barHeight}
        />
      </div>
    </div>
  );
};

export default CustomerAnalytics;
