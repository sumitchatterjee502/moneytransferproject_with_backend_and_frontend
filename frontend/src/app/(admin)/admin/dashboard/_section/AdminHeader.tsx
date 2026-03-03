"use client";
import React, { useState, useEffect } from "react";
// import Sidebar from "./Sidebar";
import dynamic from "next/dynamic";
const Sidebar = dynamic(() => import("./Sidebar"), { ssr: false });
import { signOut, useSession } from "next-auth/react";

type SessionUser = {
  name?: string | null;
  image?: string | null;
  usertype?: string | null;
  token?: string;
  userId?: string;
  mobile?: string;
  countryCode?: string;
};

const getInitials = (name?: string | null) => {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  const initials = parts.slice(0, 2).map(s => s[0]?.toUpperCase() ?? "").join("");
  return initials || "U";
};

const AdminHeader = () => {
  const { data: session } = useSession();
  const user = (session?.user as SessionUser) || {};
  const [initials, setInitials] = useState<string>("U");
  const [isSidebar, setIsSidebar] = useState(false);

  // Set the initials only once the component has mounted
  useEffect(() => {
    if (user.name) {
      setInitials(getInitials(user.name));
    }
  }, [user.name]);

  const displayName = user.name ?? "User";
  const displayRole = user.usertype ?? "—";

  useEffect(() => {
    if (isSidebar) {
      document.body.classList.add("menu_active");
    } else {
      document.body.classList.remove("menu_active");
    }
  }, [isSidebar]);

  const toggleDropdown = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = document.getElementById("userBtn");
    const dropdown = document.getElementById("userMenu");
    if (btn?.contains(e.target as Node)) {
      dropdown?.classList.toggle("hidden");
    } else if (!dropdown?.contains(e.target as Node)) {
      dropdown?.classList.add("hidden");
    }
  };

  const handleOverlay = () => {
    setIsSidebar(false);
  };

  return (
    <>
      <div
        id="overlay"
        className={`fixed inset-0 bg-black/40 z-[5] ${isSidebar ? "" : "hidden"}`}
        onClick={handleOverlay}
      ></div>

      <header className="bg-white shadow-sm flex items-center justify-between px-4 lg:px-6 py-[15px] sticky top-0 z-10 ">
        <div className="flex items-center gap-3 lg:hidden">
          <button
            aria-label="Open menu"
            className="p-2 rounded-lg border border-[#E9E8F3] mob_trigger"
            onClick={() => setIsSidebar((prev) => !prev)}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="w-[100px]">
            <img src="/images/logo.png" alt="Logo" />
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-6 pl-2">
          <span className="text-[24px] font-semibold text-[#535353]">Dashboard</span>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-lg border border-[#ECECF6] hover:bg-[#F6F6FB] ">
            <i className="fa-solid fa-bell text-[22px]"></i>
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          <div className="relative">
            <button
              id="userBtn"
              className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-lg border border-[#ECECF6] hover:bg-[#F6F6FB]"
              onClick={(e) => toggleDropdown(e)}
            >
              {/* Avatar */}
              {user.image ? (
                <img
                  src={user.image}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#7FBD41] flex items-center justify-center text-white text-sm font-semibold">
                  {initials}
                </div>
              )}

              {/* Name/Role (was hard-coded) */}
              <div className="hidden sm:block text-left">
                <div className="text-[13px] text-[#000]">{displayRole}</div>
              </div>

              <svg className="w-4 h-4 ml-1" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <div
              id="userMenu"
              className="hidden absolute right-0 mt-2 w-64 bg-white border border-[#EFEFF6] rounded-2xl shadow-lg overflow-hidden"
            >
              <div className="flex gap-3 p-4">
                {user.image ? (
                  <img
                    src={user.image}
                    alt={displayName}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#7FBD41] flex items-center justify-center text-[#fff] text-sm font-semibold">
                    {initials}
                  </div>
                )}
                <div>
                  <div className="text-[15px] font-semibold text-[#000]">
                    {displayName}
                  </div>
                  <div className="text-[12px] text-[#8E8CA6]">
                    {displayRole}
                  </div>
                </div>
              </div>

              <div className="px-2 py-1">
                <a className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#D1B2FF]" href="#">
                  <i className="fa-solid fa-user"></i>
                  Manage Account
                </a>
                <a className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#D1B2FF]" href="#">
                  <i className="fa-solid fa-grip-lines"></i>
                  View
                </a>
              </div>

              <div className="border-t border-[#EFEFF6]"></div>
              <button
                className="w-full text-left flex items-center gap-3 px-4 py-3 text-[#26233A] hover:bg-[#D1B2FF] cursor-pointer"
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
              >
                <i className="fa-solid fa-arrow-right-from-bracket"></i>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default AdminHeader;
