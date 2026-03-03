import React from "react";
import AdminLayout from "../AdminLayout";
import TransactionContainer from "./_section/TransactionContainer";

const page = () => {
  return (
    <AdminLayout>
      <TransactionContainer />
    </AdminLayout>
  );
};
export default page;
