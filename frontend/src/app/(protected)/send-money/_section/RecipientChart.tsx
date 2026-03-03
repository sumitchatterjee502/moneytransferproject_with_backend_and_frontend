// RecipientChart.tsx
"use client";
import React, { useRef } from "react";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

type Props = {
  labels: string[];      // from API graph.labels
  values: number[];      // from API graph.values
  rateText?: string;     // from API displayText or fallback
  timestamp?: string;    // ISO
};

export default function RecipientChart({ labels, values, rateText, timestamp }: Props) {
  const chartRef = useRef<any>(null);

  const data = {
    labels,
    datasets: [
      {
        label: "GBP → USD",
        data: values,
        fill: true,
        backgroundColor: (ctx: any) => {
          const { ctx: canvas } = ctx.chart;
          const g = canvas.createLinearGradient(0, 0, 0, 300);
          g.addColorStop(0, "rgba(102, 52, 177, 0.3)");
          g.addColorStop(1, "rgba(102, 52, 177, 0)");
          return g;
        },
        borderColor: "#6634B1",
        borderWidth: 1,
        tension: 0,
        pointRadius: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: {
      x: {
        ticks: {
          color: "#999999",
          font: { size: typeof window !== "undefined" && window.innerWidth < 768 ? 10 : 16 },
          padding: 12,
        },
        grid: { display: false },
      },
      y: { display: false, grid: { display: false } },
    },
  };

  const headerStamp = timestamp
    ? new Date(timestamp).toLocaleString("en-GB", { hour12: true })
    : "—";

  return (
    <div className="bg-[#fff] rounded-[10px] text-black w-full border border-[#B2B2B2]">
      <div className="lg:text-[18px] sm:text-[16px] text-[14px] text-[#999999] lg:p-[30px] p-[20px] pb-[0px]">
        {headerStamp}
        <span className="block xl:text-[24px] lg:text-[22px] md:text-[20px] sm:text-[18px] text-[16px] font-semibold text-[#000]">
          {rateText || "Rate unavailable"}
        </span>
      </div>
      <div className="md:!h-[320px] h-[250px] !w-full">
        <Line ref={chartRef} data={data} options={options as any} />
      </div>
    </div>
  );
}
