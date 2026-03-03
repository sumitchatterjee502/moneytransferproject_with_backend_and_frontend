// ChartComponent.tsx
import React from "react";
import LineChartOne from "@/app/component/charts/LineChartOne";

export type ChartProps = {
  stats: { totalUsers: number; totalTransactions: number } | null;
  loading?: boolean;
  userType?: string;
};

const ChartComponent: React.FC<ChartProps> = ({ stats, loading, userType }) => {
  return (
    <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EFEFF6] p-5">
      <div className="text-[20px] font-medium text-[#6634B1] mb-4">
        Production Notes
      </div>
      <div className="md:h-[400px] h-[250px] rounded-xl bg-[#F7F7FB] relative overflow-hidden">
        <LineChartOne stats={stats} loading={!!loading} userType={userType} />
      </div>
    </div>
  );
};

export default ChartComponent;
