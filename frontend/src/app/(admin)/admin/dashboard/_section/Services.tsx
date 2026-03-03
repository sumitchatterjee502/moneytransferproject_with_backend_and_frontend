"use client";
import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

const Services = () => {
  const { data: session } = useSession();
  const userType = session?.user?.usertype;

  const allServices = [
    {
      id: 1,
      managementType: "Customer",
      management: "Management",
      icon: "fa-solid fa-users text-[22px] text-[#6634B1]",
      url: "/admin/customers",
    },
    {
      id: 2,
      managementType: "Transaction",
      management: "Management",
      icon: "fa-solid fa-money-bill-transfer text-[22px] text-[#6634B1]",
      url: "/admin/user-transaction",
    },
    {
      id: 3,
      managementType: "Operator",
      management: "Management",
      icon: "fa-solid fa-boxes-packing text-[22px] text-[#6634B1]",
      url: "/admin/operator-management",
    },
    // {
    //   id: 4,
    //   managementType: "Operator permission",
    //   management: "Management",
    //   icon: "fa-solid fa-gear text-[22px] text-[#6634B1]",
    //   url: "/admin/operator-permission",
    // },
    {
      id: 5,
      managementType: "Business parameter",
      management: "Management",
      icon: "fa-solid fa-gear text-[22px] text-[#6634B1]",
      url: "/admin/business-settings",
    },
  ];

  // ✅ Only show Transaction for OPERATOR, otherwise show all
  const servicesToShow =
    userType === "OPERATOR"
    ? allServices.filter((s) => s.id === 1 || s.id === 2) 
      : allServices;

  return (
    <div className="bg-white rounded-2xl border border-[#EFEFF6] p-5">
      <div className="text-[20px] font-medium text-[#6634B1] mb-4">Services</div>
      <div className="grid sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-6">
        {servicesToShow.map((item) => (
          <Link
            className="group flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-[#F7F7FB] hover:bg-[#DCC4FF]/40 transition"
            key={item.id}
            href={item.url}
          >
            <div className="2xl:w-20 w-14 2xl:h-20 h-14 rounded-xl bg-[#DCC4FF] flex items-center justify-center">
              <i className={item.icon}></i>
            </div>
            <div className="text-center">
              <div className="text-[15px] font-medium text-[#26233A] leading-tight">
                {item.managementType}
              </div>
              <div className="text-[13px] text-[#8E8CA6] -mt-0.5">
                {item.management}
              </div>
            </div>
          </Link>
        ))}

        {/* {userType !== "OPERATOR" && (
          <button className="group flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-[#F7F7FB] hover:bg-[#DCC4FF]/40 transition">
            <div className="2xl:w-20 w-14 2xl:h-20 h-14 rounded-2xl bg-white border border-[#E7EEF9] flex items-center justify-center">
              <div className="text-[12px] text-[#8E8CA6] leading-none text-center">
                <div>All</div>
                <div>Services</div>
              </div>
            </div>
            <div className="text-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#6634B1] flex items-center justify-center text-[#6634B1]">
                +
              </div>
            </div>
          </button>
        )} */}
      </div>
    </div>
  );
};

export default Services;
