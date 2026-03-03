'use client';
import React from "react";
import UserTransaction from "./_section/UserTransaction";

const TransactionHistory: React.FC = () =>{

    return(
        <>
            <div className="2xl:pt-[5px] xl:pt-[20px] pt-[0] 2xl:pb-[5px] lg:pb-[26px] pb-[0] 2xl:pl-[60px] pl-[0px] lg:block hidden">
                <h2 className="2xl:text-[28px] lg:text-[26px] text-[#000] mb-[10px]">
                    Transaction History
                </h2>
            </div>
            <div className="2xl:px-[40px] px-[0]">
                <div className="lg:bg-white bg-transparent rounded-[20px] lg:shadow-lg shadow-none w-full 2xl:p-[50px] lg:p-[30px] p-[0px]">

                    <UserTransaction />
                </div>
            </div>
        </>
    )
}

export default TransactionHistory