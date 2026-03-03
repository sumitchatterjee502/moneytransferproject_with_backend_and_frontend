"use client";
import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import axiosInstance from "@/utils/axios";

interface TransactionDetails {
  totalAmount: string;
  totalAirtimeTransactionAmount: string;
  totalElectricityTransactionAmount: string;
}

const TotalTransaction: React.FC = () => {
  const { data: session, status } = useSession();
  const [transactions, setTransactions] = useState<TransactionDetails>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    fetchAllTransactionsDetails();
    // eslint-disable-next-line
  }, [session, status]);

  const fetchAllTransactionsDetails = async () => {
    if (!session?.user?.userId || !session?.user?.token) {
      setLoading(false);
      return;
    }
    try {
      const payload = {
        userId: session.user.userId,
      };

      const res = await axiosInstance.post(
        "/users/fetch-all-transactions-details",
        payload,
        {
          headers: {
            Authorization: `Bearer ${session.user.token}`,
          },
        }
      );

      setTransactions(res.data?.responseData || []);
    } catch (error) {
      // Optionally handle error
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
        <div className="flex flex-col items-center justify-center py-12">
            <svg className="animate-spin h-10 w-10 text-[#6634B1] mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
            </svg>
            <p className="text-[16px] font-medium text-[#6634B1]">Loading transactions...</p>
        </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-[10px] xl:py-[40px] md:py-[25px] py-[15px] xl:px-[30px] md:px-[20px] px-[15px]">
        <h2 className="font-semibold text-[#6634B1] xl:text-[24px] lg:text-[20px] md:text-[18px] text-[16px] lg:leading-[26px] md:leading-[22px] leading-[22px] xl:mb-[40px] md:mb-[20px] mb-[15px]">
          Total Transactions
        </h2>
        <span className="md:text-[30px] text-[22px] leading-[26px] font-semibold text-[#EE34B1] md:mb-[20px] mb-[10px] block">
          ${transactions?.totalAmount || "0.00"}
        </span>
        <div className="flex flex-col gap-[20px]">
          <div className="grid grid-cols-2 gap-[10px]">
            <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
              Airtime:
            </label>
            <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
              ${transactions?.totalAirtimeTransactionAmount || "0.00"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-[10px]">
            <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
              Money Transfer:
            </label>
            <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
              $0.00
            </p>
          </div>
          <div className="grid grid-cols-2 gap-[10px]">
            <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
              Electricity Bill
            </label>
            <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
              ${transactions?.totalElectricityTransactionAmount || "0.00"}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default TotalTransaction;