"use client";
import React from "react";

const UnpaidBill: React.FC = ()=>{

    return(
        <>
            <div className="bg-white rounded-[10px] xl:py-[40px] md:py-[25px] py-[15px] xl:px-[30px] md:px-[20px] px-[15px]">
                <h2 className="font-semibold text-[#6634B1] xl:text-[24px] lg:text-[20px] md:text-[18px] text-[16px] lg:leading-[26px] md:leading-[22px] leading-[22px] xl:mb-[40px] md:mb-[20px] mb-[15px]">
                  Unpaid Bills
                </h2>
                <div className="flex flex-col md:gap-[20px] gap-[10px]">
                  <div className="grid grid-cols-2 gap-[10px]">
                    <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
                        Service:
                    </label>
                    <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
                      Electricity Bill July 2025
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-[10px]">
                    <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
                        Issued:
                    </label>
                    <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
                      June 20, 2025
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-[10px]">
                    <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
                        Due Date:
                    </label>
                    <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]]">
                      July 5, 2025
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-[10px]">
                    <label className="md:text-[16px] text-[14px] md:leading-[26px] leading-[18px] text-[#535353]">
                        Amount to pay:
                    </label>
                    <p className="text-right text-[#000] font-semibold md:text-[16px] sm:text-[14px] text-[13px] md:leading-[26px] leading-[18px]">
                      $543.67
                    </p>
                  </div>
                </div>
              </div>
        </>
    )
}

export default UnpaidBill