'use client';
import React from 'react'
import SendMoney from './_section/SendMoney'

const page = ({
  searchParams,
}: {
  searchParams: Promise<{ retry?: string; txnId?: string }>;
}) => {
  const params = React.use(searchParams);
  
  return (
    <div className="outer_body flex flex-col bg-[#f8f3ff]">
      <div className="2xl:pt-[5px] xl:pt-[20px] pt-[0] 2xl:pb-[5px] lg:pb-[26px] pb-[0] 2xl:pl-[60px] pl-[0px] lg:block hidden">
          <h2 className="2xl:text-[28px] lg:text-[26px] text-[#000] mb-[10px]">
            Send Money
          </h2>
          {/* <p className="2xl:text-[18px] lg:text-[16px]  2xl:leading-[31px] lg:leading-[24px] text-[#535353]">Send Money
            Quickly and Securely Anytime
          </p> */}
        </div>
      <SendMoney retryTxnId={params?.txnId || ""} isRetry={params?.retry === "true"} />
    </div>
  )
}

export default page
