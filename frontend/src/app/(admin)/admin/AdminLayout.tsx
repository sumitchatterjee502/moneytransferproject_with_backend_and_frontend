"use client";
import React, { ReactNode, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import AdminHeader from "./dashboard/_section/AdminHeader";
import Tasks from "./dashboard/_section/Tasks";
//import Sidebar from "./dashboard/_section/Sidebar";
import dynamic from "next/dynamic";
const Sidebar = dynamic(() => import("./dashboard/_section/Sidebar"), { ssr: false });
interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const { data: session, status } = useSession();
  const router = useRouter();
  console.log("session?.user?.usertype", session?.user?.usertype);
  
  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user?.usertype || (session.user.usertype !== "ADMIN" && session.user.usertype !== "OPERATOR")
    ) {
      router.replace("/admin/login");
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
  if (
    status !== "authenticated" ||
    !session?.user?.usertype ||
    (session.user.usertype !== "ADMIN" && session.user.usertype !== "OPERATOR")
  ) {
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
    <div className="min-h-screen flex">
      <div
        id="overlay"
        className="fixed inset-0 bg-black/40 hidden z-[5]"
      ></div>
      <Sidebar />
      <main className="flex-1 flex flex-col flex-1 flex flex-col 2xl:ml-[285px] lg:ml-[250px] ml-[0] min-h-screen bg-[#f8f3ff] 2xl:ml-[285px] lg:ml-[250px] ml-[0] min-h-screen bg-[#f8f3ff] min-w-0">
        {/* <!-- Top bar --> */}
        <AdminHeader />
        <div className="flex xl:flex-row flex-col w-full min-h-screen">
          {children}
          {/* <Tasks /> */}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
