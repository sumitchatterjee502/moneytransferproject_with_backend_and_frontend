'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import axiosInstance from '@/utils/axios';
import toast from 'react-hot-toast';

// Selector for txnId from your sendMoney slice
const selectSendMoneyTxnId = (state: any) => state.sendMoney?.transactionId;

const PaymentPage: React.FC = () => {
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [isSubmitting, setIsSubmitting] = useState(false); // <-- NEW
  const { data: session } = useSession();

  const txnId = useSelector(selectSendMoneyTxnId);

  const changeValue = async (value: string) => {
    setPaymentStatus(value as 'success' | 'failed');

    const token  = session?.user?.token;
    const userId = session?.user?.userId;

    if (!txnId)  return toast.error('Missing transaction ID. Please go back and try again.');
    if (!token)  return toast.error('You are not authenticated.');
    if (!value)  return toast.error('Please select a payment status.');
    if (!userId) return toast.error('Missing user id.');

    try {
      setIsSubmitting(true); // <-- NEW: start loader

      const payload = { txnId, status: value, userId };

      const res = await axiosInstance.post(
        // `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users/update-transction`,
        `/users/update-transction`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const ok =
        res.status >= 200 &&
        res.status < 300 &&
        res.data?.transaction &&
        res.data.transaction.status === 'PAYMENT_CONFIRMED';

      if (ok) {
        toast.success("PAYMENT SUCCESS");
        router.push('/send-money/receipt');
        return;
      }

      toast.error(res?.data?.message || 'Failed to update transaction.');
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || 'Something went wrong while updating the transaction.');
    } finally {
      setIsSubmitting(false); // <-- NEW: stop loader
    }
  };

  return (
    <div className="">
      {/* Loader overlay */}
      {/* {isSubmitting && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40"
          role="status"
          aria-live="polite"
          aria-label="Loading"
        >
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
          <span className="sr-only">Processing payment…</span>
        </div>
      )} */}

      <div className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5 2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]">
        <div className="mb-3 w-full max-w-md">
          <div className="mb-2 text-sm text-gray-600">
            <span className="font-medium">Transaction ID:</span> {txnId ?? '—'}
          </div>

          <label className="block mb-[5px] text-[15px] font-medium text-[#000]">
            Payment Status
          </label>
          <select
            onChange={(e) => changeValue(e.target.value)}
            className="w-full lg:p-[20px] md:p-[15px] p-[10px] border rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-gray-100 disabled:cursor-not-allowed"
            defaultValue=""
            disabled={!txnId || isSubmitting} // <-- disable while loading
            aria-disabled={!txnId || isSubmitting}
          >
            <option value="" disabled>Select</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>

          {/* Optional small helper text */}
          {isSubmitting && (
            <p className="mt-2 text-sm text-gray-600">Updating transaction, please wait…</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
