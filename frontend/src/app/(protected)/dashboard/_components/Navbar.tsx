//"use client";
import React from "react";
import Image from "next/image";

const Navbar: React.FC = ()=>{

    return(
        <div className="flex items-center gap-[10px] cursor-pointer mb-[20px] lg:hidden ">
            <span className="w-[35px] h-[35px] rounded-full overflow-hidden">
                <Image 
                    src="/images/thumb.png" 
                    alt="User" 
                    width={15}
                    height={15}
                />
            </span>
            <div className="text-left">
              <p className="text-[14px] font-semibold text-[#535353]">Welcome Clive!</p>
              <p className="text-[12px] text-[#EE34B1]">(+44) 06784345</p>
            </div>
        </div>
    )
}

export default Navbar