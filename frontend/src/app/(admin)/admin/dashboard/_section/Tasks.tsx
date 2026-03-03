import React from "react";
import { Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const Tasks = () => {
  const tasks = [
    {
      id: 1,
      task: "Approve funds load",
      status: "Completed",
    },
    {
      id: 2,
      task: "Handle customer enquiries and complaints",
      status: "Pending",
    },
    {
      id: 3,
      task: "Review transaction logs",
      status: "Failed",
    },
    {
      id: 4,
      task: "Approve funds load",
      status: "Completed",
    },{
      id: 5,
      task: "Approve funds load",
      status: "Completed",
    },
  ];

  // Example pie chart data
  const completed = tasks.filter(t => t.status === "Completed").length;
  const pending = tasks.filter(t => t.status === "Pending").length;
  const failed = tasks.filter(t => t.status === "Failed").length;

  const pieData = {
    labels: ["Completed", "Pending", "Failed"],
    datasets: [
      {
        data: [completed, pending, failed],
        backgroundColor: ["#00A36C", "#FFA500", "#FF3B30"],
        borderWidth: 0,
      },
    ],
  };

  return (
    <aside className="xl:block 2xl:w-[20%] xl:w-[25%] w-full h-full xl:px-0 lg:px-6 px-4 xl:mb-0 mb-6">
      <div className="bg-white border-l border-[#EFEFF6] p-5 xl:rounded-0 rounded-2xl">
        <div className="text-[20px] font-medium text-[#6634B1] mb-4">Transactions</div>
        <div className="mb-6 flex justify-center">
          {/* <div className="w-32 h-32">
            <Pie data={pieData} options={{ plugins: { legend: { display: false } } }} />
          </div> */}
        </div>
        {/* <div className="space-y-3">
          {tasks.map((item) => {
            return (
              <div
                className="bg-[#DCC4FF] p-3 rounded-xl flex justify-between items-center"
                key={item.id}
              >
                <span className="text-sm text-[#000]">{item.task}</span>
                <button className="p-1 hover:bg-white rounded-md">...</button>
              </div>
            );
          })}
        </div> */}
      </div>
    </aside>
  );
};

export default Tasks;
