import React from "react";
import type { DashboardStats } from "../../../../../lib/api/admin/dashboad";

type Props = {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  userType?: string; 
};

const numberFmt = (n: number) => new Intl.NumberFormat().format(n);

const CardComponents: React.FC<Props> = ({ stats, loading, error , userType}) => {
  if (loading) {
    return <div className="p-5">Loading...</div>;
  }

  if (error) {
    return <div className="p-5 text-red-600">Error: {error}</div>;
  }

  let data = [
    {
      id: 1,
      label: "No of Customers",
      total: stats ? numberFmt(stats.totalUsers) : "0",
      percentage: "7.3%",
      time: "Since last week",
    },
    {
      id: 2,
      label: "No of Transactions",
      total: stats ? numberFmt(stats.totalTransactions) : "0",
      percentage: "12.5%",
      time: "Since last week",
    },
  ];
  // if (userType === "OPERATOR") {
  //   data = data.filter((d) => d.id === 2);
  // }

  return (
    <div className="lg:space-y-5 space-y-0 flex lg:flex-col sm:flex-row flex-col lg:gap-0 gap-3">
      {data.map((item) => (
        <div
          className="bg-white rounded-2xl border border-[#EFEFF6] p-5 lg:w-full sm:w-1/2 w-full"
          key={item.id}
        >
          <div className="text-[20px] font-medium text-[#6634B1] mb-4">
            {item.label}
          </div>
          <div className="mt-4 mb-1 text-3xl font-bold text-[#26233A]">
            {item.total}
          </div>
          <div className="text-md text-[#00A36C] font-medium">
            <i className="fa-solid fa-arrow-trend-up"></i> {item.percentage}{" "}
            <span className="text-[#8E8CA6] font-normal">{item.time}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CardComponents;
