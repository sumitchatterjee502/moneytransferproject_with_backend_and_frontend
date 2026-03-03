"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import axiosInstance from "@/utils/axios";
import { FetchAllTransactionHistoryApi } from "@/lib/api/fetchAllTrabsactionHistoryApi";
import { TransactionStatus } from "@/utils/transactionStatus";
import TransactionDetailsModal from "./TransactionDetailsModal";

interface Transaction {
  id: string;
  transactionRef: string;
  mobile: string;
  transactionType: string;
  createdAt: string;
  time: string;
  amount: string;
  transactionStatus: "0" | "1" | "2" | "3";
  statusCode: "0" | "1" | "2" | "3";
  icon: string;
  recipientInfo: {
    city: string;
    countryCode: string;
    firstName: string;
    fullName: string;
    id: number;
    lastName: string;
    mobile: string;
    purposeOfTransfer: string;
  };
  payment_fullfillment_status: string;
}

const PreviousTransaction: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const itemsPerPage = 5;
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchAllTransactions();
    // eslint-disable-next-line
  }, [session, status, currentPage, itemsPerPage]);

  const fetchAllTransactions = async () => {
    if (!session?.user?.userId || !session?.user?.token) {
      setLoading(false);
      return;
    }
    try {
      const token = session?.user?.token as string;
      const payload = {
        userId: session.user.userId,
        page: currentPage,
        pageSize: itemsPerPage,
      };
      const res = await FetchAllTransactionHistoryApi(payload, token);
      console.log("Transaction Response Home:", res);
      setTransactions(res?.responseData?.transactions || []);
      setTotalCount(res?.responseData?.total || 0);
    } catch (e) {
      setTransactions([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePrevPage = () =>
    currentPage > 1 && setCurrentPage(currentPage - 1);
  const handleNextPage = () =>
    currentPage < totalPages && setCurrentPage(currentPage + 1);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalCount);
  

  return (
    <>
      <div className="col-span-2 bg-[#fff] rounded-[10px] xl:py-[40px] md:py-[25px] py-[15px] xl:px-[30px] md:px-[20px] px-[15px]">
        <h2 className="font-semibold text-[#6634B1] xl:text-[24px] lg:text-[20px] md:text-[18px] text-[16px] lg:leading-[26px] md:leading-[22px] leading-[22px] xl:mb-[40px] md:mb-[20px] mb-[15px]">
          Previous Transactions
        </h2>

        {/* Table Header - Desktop only */}
        <div className="hidden md:grid md:grid-cols-12 gap-[10px] pb-[15px] mb-[20px] border-b-2 border-[#F0F0F0]">
          <div className="col-span-3">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Transaction Details
            </h3>
          </div>
          <div className="col-span-2">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Date & Time
            </h3>
          </div>
          <div className="col-span-2">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Reference
            </h3>
          </div>
          <div className="col-span-2">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Amount
            </h3>
          </div>
          <div className="col-span-2">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Status
            </h3>
          </div>
          <div className="col-span-1">
            <h3 className="text-[14px] font-semibold text-[#6634B1] uppercase tracking-wide">
              Action
            </h3>
          </div>
        </div>

        {/* Transactions List */}
        <div className="md:space-y-[8px] space-y-[10px] mb-[30px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <svg
                className="animate-spin h-10 w-10 text-[#6634B1] mb-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                ></path>
              </svg>
              <p className="text-[16px] font-medium text-[#6634B1]">
                Loading transactions...
              </p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center text-[#999] py-12">
              <div className="mb-4">
                <svg
                  className="w-16 h-16 mx-auto text-[#DADADA]"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm2 6a2 2 0 104 0 2 2 0 00-4 0zm6 0a2 2 0 104 0 2 2 0 00-4 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <p className="text-[16px] font-medium">No transactions found</p>
              <p className="text-[14px] text-[#ADADAD] mt-1">
                Your transaction history will appear here
              </p>
            </div>
          ) : (
            transactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))
          )}
        </div>

        {/* Pagination Controls */}
        {totalCount > 0 && !loading && (
          <div className="flex flex-col md:flex-row md:items-center justify-between pt-[20px] border-t border-[#E5E5E5] gap-4">
            {/* Items info */}
            <div className="text-[#535353] md:text-[14px] text-[12px] order-2 md:order-1">
              {totalCount === 0
                ? "Showing 0 transactions"
                : `Showing ${
                    startIndex + 1
                  }-${endIndex} of ${totalCount} transactions`}
            </div>

            {/* Pagination buttons */}
            <div className="flex items-center justify-center md:justify-end gap-[8px] order-1 md:order-2">
              {/* Previous button */}
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className={`px-[16px] py-[8px] rounded-[8px] text-[14px] font-medium transition-all duration-200 ${
                  currentPage === 1
                    ? "text-[#ADADAD] cursor-not-allowed bg-[#F8F9FA]"
                    : "text-[#6634B1] hover:bg-[#6634B1] hover:text-white border border-[#6634B1] hover:border-[#6634B1] cursor-pointer"
                }`}
              >
                Previous
              </button>

              {/* Page numbers */}
              <div className="flex items-center gap-[4px]">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
                  let page;
                  if (totalPages <= 5) {
                    page = index + 1;
                  } else if (currentPage <= 3) {
                    page = index + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + index;
                  } else {
                    page = currentPage - 2 + index;
                  }

                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`w-[36px] h-[36px] rounded-[8px] text-[14px] font-medium transition-all duration-200 ${
                        currentPage === page
                          ? "bg-[#6634B1] text-white shadow-md"
                          : "text-[#535353] hover:bg-[#F5F5F5] border border-[#E5E5E5] hover:border-[#6634B1] cursor-pointer"
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>

              {/* Next button */}
              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages || totalPages === 0}
                className={`px-[16px] py-[8px] rounded-[8px] text-[14px] font-medium transition-all duration-200 ${
                  currentPage === totalPages || totalPages === 0
                    ? "text-[#ADADAD] cursor-not-allowed bg-[#F8F9FA]"
                    : "text-[#6634B1] hover:bg-[#6634B1] hover:text-white border border-[#6634B1] hover:border-[#6634B1] cursor-pointer"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

const TransactionRow: React.FC<{ transaction: Transaction }> = ({
  transaction,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const dateObj = new Date(transaction.createdAt);
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  const date = `${day}/${month}/${year}`;
  const time = dateObj.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

// Safe, defensive formatter
const formatMobileNumber = (
  mobile?: string | null,
  countryCode?: string | null
) => {
  // Normalize inputs to strings
  const m = (mobile ?? "").toString().trim();
  const cc = (countryCode ?? "").toString().trim();

  if (!m) return "";              // nothing to format
  if (!cc) {
    // No country code → just strip a leading '+' if present and return
    return m.replace(/^\+/, "");
  }

  // Escape special regex chars in country code (handles '+' too)
  const escapedCountryCode = cc.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, "\\$1");

  // Remove leading +countryCode (with or without '+')
  const regex = new RegExp(`^\\+?${escapedCountryCode}`);
  const actualMobile = m.replace(regex, "").trim();

  // If nothing was removed (unexpected), fall back to original mobile (sans leading '+')
  return actualMobile || m.replace(/^\+/, "");
};



  return (
    <div className="grid grid-cols-12 gap-[10px] text-sm md:border-0 border border-[#ADADAD] md:p-[0] p-[10px] md:rounded-[0] rounded-[10px] items-center md:py-[15px] hover:bg-[#F8F9FA] transition-colors">
      {/* Status & Details - Mobile: full width, Desktop: 3 cols */}
      <div className="flex items-center gap-[10px] col-span-12 md:col-span-3">
        <span className="w-[25px] h-[25px] flex-shrink-0">
          {transaction.transactionStatus == "1" ? (
            <Image
              src="/images/completed.png"
              alt="Completed"
              width={25}
              height={25}
            />
          ) : (
            <Image
              src="/images/incompleted.png"
              alt="Incomplete"
              width={25}
              height={25}
            />
          )}
        </span>
        <div className="flex-1 min-w-0">
          <p className="md:text-[16px] text-[14px] text-[#000] font-semibold truncate">
            {transaction.mobile
              ? transaction.mobile
              : formatMobileNumber(
                  transaction?.recipientInfo?.mobile,
                  transaction?.recipientInfo?.countryCode
                )}
            <span className="block md:text-[14px] text-[12px] text-[#535353] font-normal md:leading-[24px] leading-[18px]">
              {transaction.transactionType == "1"
                ? "Airtime"
                : transaction.transactionType == "2"
                ? "Electricity"
                : "Send Money"}
            </span>
          </p>

          {/* Mobile: Show date/time here */}
          <p className="md:hidden text-[#535353] text-[12px] mt-1">
            {date} <span>{time}</span>
          </p>
        </div>
      </div>

      {/* Date & Time - Desktop only: 2 cols */}
      <div className="hidden md:block md:col-span-2">
        <p className="text-[14px] text-[#535353] font-medium">
          {date}
          <span className="block text-[13px] text-[#888] font-normal leading-[20px]">
            {time}
          </span>
        </p>
      </div>

      {/* Transaction Reference - Desktop only: 3 cols */}
      <div className="hidden md:block md:col-span-2">
        <p
          className="text-[14px] text-[#535353] font-medium truncate"
          title={transaction.transactionRef}
        >
          {transaction.transactionRef}
        </p>
      </div>

      {/* Amount - Desktop: 2 cols, Mobile: show in status section */}
      <div className="hidden md:block md:col-span-2">
        <span className="text-[16px] leading-[24px] text-[#000] font-semibold">
          $ {transaction.amount}
        </span>
      </div>

      {/* Status - Desktop: 2 cols, Mobile: show with amount */}
      <div className="col-span-12 md:col-span-2 flex md:block justify-between items-center">
        {/* Mobile: Show amount */}
        <span className="md:hidden text-[14px] leading-[22px] text-[#000] font-semibold">
          $ {transaction.amount}
        </span>

        {/* Status */}
        <p
          className={`md:text-[14px] text-[12px] md:leading-[20px] leading-[18px] font-semibold ${
            transaction.payment_fullfillment_status == "1" ? "text-[#00A933]" : "text-[#B70202]"
          }`}
        >
          {TransactionStatus[transaction.payment_fullfillment_status as keyof typeof TransactionStatus] ? TransactionStatus[transaction.payment_fullfillment_status as keyof typeof TransactionStatus] : "Cancelled"}
          {/* {transaction.statusCode == "3" ? "Complete" : "Incomplete"} */}
        </p>
      </div>

      {/* View Button - Desktop: 1 col */}
      <div className="col-span-12 md:col-span-1 flex md:justify-end">
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-3 py-1.5 md:px-4 md:py-2 text-[12px] md:text-[14px] font-medium text-[#6634B1] border border-[#6634B1] rounded-[6px] hover:bg-[#6634B1] hover:text-white transition-colors whitespace-nowrap w-full md:w-auto"
        >
          View
        </button>
      </div>

      {/* Transaction Details Modal */}
      <TransactionDetailsModal
        transactionRef={transaction.transactionRef}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default PreviousTransaction;
