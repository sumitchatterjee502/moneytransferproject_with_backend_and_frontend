import React from "react"
import AdminLayout from "../AdminLayout";
import DashboardBody from "./_section/DashboardBody";

const Dashboard = () => {
  return (
    <>
      <AdminLayout>
        <DashboardBody />
      </AdminLayout>
    </>
  );
};

export default Dashboard;