"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";
//import Sidebar from "./shared/_components/Sidebar";
import dynamic from "next/dynamic";
const Sidebar = dynamic(() => import("./shared/_components/Sidebar"), { ssr: false });
import Navbar from "./shared/_components/Navbar";
import Footer from "./shared/_components/Footer";
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import '../../Styles/css/custom.css';

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || (session?.user?.usertype && session.user.usertype !== "USER")) {
      router.replace("/signin");
    }
  }, [status, session, router]);

  // Show loading state while checking authentication
  if (status === "loading") {
    return (
      <div className="fixed inset-0 z-[9999] bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-[#6634B1]/30 border-t-[#6634B1] animate-spin" />
          <span className="text-sm text-[#333]">Loading...</span>
        </div>
      </div>
    );
  }

  // Don't render content if not authenticated - prevents flash
  if (status !== "authenticated" || (session?.user?.usertype && session.user.usertype !== "USER")) {
    return (
      <div className="fixed inset-0 z-[9999] bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-[#6634B1]/30 border-t-[#6634B1] animate-spin" />
          <span className="text-sm text-[#333]">Redirecting...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f5f5f5] text-[#333] font-['Kumbh_Sans']">
      <div className="min-h-screen flex">
        <Sidebar />
        <main className="flex-1 2xl:ml-[285px] lg:ml-[250px] ml-[0] ">
          <Navbar />
          <div className="outer_body flex flex-col xl:mt-[104px] lg:mt-[84px] mt-[56px] bg-[#f8f3ff]">
            <div className="lg:overflow-auto visible lg:p-[25px] p-[20px] inner_dody">
              {children}
            </div>
            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
}
