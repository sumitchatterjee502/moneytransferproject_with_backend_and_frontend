import React from "react";
import Image from "next/image";
import Link from "next/link";

const ActionCard: React.FC = () => {
    return (
        <div className="grid grid-cols-3 md:gap-[20px] gap-[10px] mb-[20px]">

{/* Money block */}
<Link href="/send-money">
                <div className="bg-[#DCC4FF] 2xl:py-[42px] lg:py-[30px] py-[15px] md:pl-[20px] pl-[10px] pr-[10px] rounded-[20px] hover:shadow-lg transition cursor-pointer">
                    <span className="md:w-[65px] w-[50px] md:h-[65px] h-[50px] rounded-full bg-[#fff] flex items-center justify-center mb-[10px]">
                        <Image
                            src="/images/send-money.png"
                            alt=""
                            className="md:w-[auto] w-[30px]"
                            width={100}
                            height={100}
                        />
                    </span>
                    <span className="2xl:text-[22px] sm:text-[18px] text-[13px] text-[#000]">
                        Send <b className="font-semibold  2xl:inline block">Money</b>
                    </span>
                </div>
            </Link>

            {/* Airtime (already correct) */}
            <Link href="/send-airtime">
                <div className="bg-[#FFBEEA] 2xl:py-[42px] lg:py-[30px] py-[15px] md:pl-[20px] pl-[10px] pr-[10px] rounded-[20px] hover:shadow-lg transition cursor-pointer">
                    <span className="md:w-[65px] w-[50px] md:h-[65px] h-[50px] rounded-full bg-[#fff] flex items-center justify-center mb-[10px]">
                        <Image
                            src="/images/rharge.png"
                            alt=""
                            className="md:w-[auto] w-[30px]"
                            width={100}
                            height={100}
                        />
                    </span>
                    <span className="2xl:text-[22px] sm:text-[18px] text-[13px] text-[#000]">
                        Send <b className="font-semibold 2xl:inline block">Airtime</b>
                    </span>
                </div>
            </Link>

            {/* ✅ Wrap Electricity Bill block in Link */}
            <Link href="/electricity-bill">
                <div className="bg-[#D1B2FF] 2xl:py-[42px] lg:py-[30px] py-[15px] md:pl-[20px] pl-[10px] pr-[10px] rounded-[20px] hover:shadow-lg transition cursor-pointer">
                    <span className="md:w-[65px] w-[50px] md:h-[65px] h-[50px] rounded-full bg-[#fff] flex items-center justify-center mb-[10px]">
                        <Image
                            src="/images/electric-bill.png"
                            alt=""
                            className="md:w-[auto] w-[30px]"
                            width={100}
                            height={100}
                        />
                    </span>
                    <span className="2xl:text-[22px] sm:text-[18px] text-[13px] text-[#000]">
                        Buy <b className="font-semibold 2xl:inline block">Electricity</b>
                    </span>
                </div>
            </Link>
            

        </div>
    );
};

export default ActionCard;
