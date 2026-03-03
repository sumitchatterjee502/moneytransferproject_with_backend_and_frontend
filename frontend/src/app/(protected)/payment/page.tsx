'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from "next-auth/react";
import { useSelector, shallowEqual } from "react-redux";
import axiosInstance from "@/utils/axios";
import toast from "react-hot-toast";

const selectTransactionDetails = (state: any) => [
    state.airtimeBill.mno,
    state.airtimeBill.currency,
    state.airtimeBill.mobileNumber,
    state.airtimeBill.countryCode,
    state.airtimeBill.voucher,
    state.airtimeBill.amount,
];

interface PaymentPageProps {
  transactionId: string;
}


const PaymentPage: React.FC<PaymentPageProps> = ({transactionId}) => {
    console.log("id4",transactionId)
    const router = useRouter();
    const searchParams = useSearchParams();
    const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');
    const [loading, setLoading] = useState(true);
    const { data: session, status } = useSession();
    const transactionRef = useSelector(
        (state: any) => state.airtimeBill.transactionRef
    );

    const transactionDetails = useSelector(
        (state: any) => state.airtimeBill.transactioDetails
    );
    
    const changeValue = async(data: string) => {
        console.log(data);
        const status = data;
        const token = session?.user?.token;
        const userId = session?.user?.userId;
        //if (status === 'success') {
        try {
            console.log("transactionDetails", transactionDetails);
            const transactionReponse = await axiosInstance.post('users/air-time-reacherge', {
                transactionRef: transactionRef
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })
            const resData = transactionReponse.data;
            console.log("test",transactionReponse);
            console.log("resData",resData);
            if (resData?.error) {
                setLoading(false)
                toast.error(resData?.message || "Failed to create airtime transaction.");
            }else{
                toast.success(resData?.message || "Airtime transaction created successfully.");
                router.push("/receipt")
            }
        } catch (error: any) {
            setLoading(false);
            console.error("API Error:", error);
            
            if (error.code === 'ECONNABORTED') {
                toast.error("Request timeout. Please check your connection and try again.");
            } else if (error.response?.status === 404) {
                toast.error("API endpoint not found. Please contact support.");
            } else if (error.response?.status >= 500) {
                toast.error("Server error. Please try again later.");
            } else if (error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Network error. Please check your connection and try again.");
            }
        }
            
            
        //}
        //setPaymentStatus()
    };

    



    return (
        <div className="">
             <div
                className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5 2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]"
                
            >
                <div className="mb-3">
                    <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
                        Payment Status
                    </label>
                    <select
                        onChange={e => changeValue(e.target.value)}
                        className="w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]">
                        <option value="">Select</option>
                        <option value="success">Success</option>
                        <option value="failed">Failed</option>
                    </select>
                </div>

            </div>
           
            {/* <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full mx-4">
                {paymentStatus === 'success' ? (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Successful!</h2>
                        <p className="text-gray-600 mb-6">Your airtime has been sent successfully.</p>
                        <div className="space-y-3">
                            <Link 
                                href="/dashboard"
                                className="block w-full bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 transition-colors"
                            >
                                Go to Dashboard
                            </Link>
                            <Link 
                                href="/send-airtime"
                                className="block w-full bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                Send More Airtime
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Failed</h2>
                        <p className="text-gray-600 mb-6">Sorry, your payment could not be processed. Please try again.</p>
                        <div className="space-y-3">
                            <button 
                                onClick={handleRetry}
                                className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 transition-colors"
                            >
                                Try Again
                            </button>
                            <Link 
                                href="/send-airtime"
                                className="block w-full bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                Back to Send Airtime
                            </Link>
                        </div>
                    </div>
                )}
            </div> */}
        </div>
    );
};

export default PaymentPage;
