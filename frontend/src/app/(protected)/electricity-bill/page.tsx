'use client';
import React from "react";
import SendForm from "./_components/SendForm";

const ElectricityBill = ({
  searchParams,
}: {
  searchParams: Promise<{ retry?: string; transactionRef?: string }>;
}) => {
  const params = React.use(searchParams);
  
  return (
    <>
      <div className="2xl:pt-[5px] xl:pt-[20px] pt-[0] 2xl:pb-[5px] lg:pb-[26px] pb-[0] 2xl:pl-[60px] pl-[0px] lg:block hidden">
        <h2 className="2xl:text-[28px] lg:text-[26px] text-[#000] mb-[10px]">
          Buy Electricity
        </h2>
      </div>

      <div className="2xl:px-[40px] px-[0]">
        <div className="lg:bg-white bg-transparent rounded-[20px] lg:shadow-lg shadow-none w-full 2xl:p-[50px] lg:p-[30px] p-[0px]">
          <SendForm
            retryTransactionRef={params?.transactionRef || ""}
            isRetry={params?.retry === "true"}
          />
        </div>
      </div>
    </>
  );
};

export default ElectricityBill;