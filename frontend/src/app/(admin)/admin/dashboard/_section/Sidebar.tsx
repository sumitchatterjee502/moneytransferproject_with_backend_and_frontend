// src/app/(admin)/_layout/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useWithLoader } from "@/lib/hooks/use-with-loader";

interface SidebarItem {
  title: string;
  href: string;
  icon: string;
  submenu?: { title: string; href: string; icon: string }[];
}

/** Exact match for links (prevents double highlight) */
function isExact(pathname: string, href: string) {
  if (!href || href === "#") return false;
  const p = pathname.replace(/\/+$/, "");
  const h = href.replace(/\/+$/, "");
  return p === h;
}

/** For parent groups: open/highlight parent if any child is active or a deeper route under it */
function isGroupActive(pathname: string, submenu?: { href: string }[]) {
  if (!submenu?.length) return false;
  const p = pathname.replace(/\/+$/, "");
  return submenu.some(({ href }) => {
    const h = href.replace(/\/+$/, "");
    return p === h || p.startsWith(h + "/");
  });
}

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const withLoader = useWithLoader();

  const allSidebarElements: SidebarItem[] = [
    { title: "Dashboard", href: "/admin/dashboard", icon: "fa-solid fa-house" },
    { title: "Customer list", href: "/admin/customers", icon: "fa-solid fa-users" },

    {
      title: "Transactions",
      href: "#",
      icon: "fa-solid fa-money-bill-transfer",
      submenu: [
        {
          title: "Airtime/Electricity",
          href: "/admin/user-transaction",
          icon: "fa-solid fa-money-bill-transfer",
        },
        {
          title: "Send Money",
          href: "/admin/user-transaction/send-money",
          icon: "fa-solid fa-money-bill-transfer",
        },
        {
          title: "Cards Approval",
          href: "/admin/cards-approval",
          icon: "fa-solid fa-money-bill-transfer",
        }
      ],
    },

    {
      title: "Failed Top Ups ",
      href: "#",
      icon: "fa-solid fa-money-bill-transfer",
      submenu: [
        {
          title: "Failed Electricity",
          href: "/admin/failed-top-ups/failed-electricity-top-ups",
          icon: "fa-solid fa-money-bill-transfer",
        },
        {
          title: "Failed Airtime",
          href: "/admin/failed-top-ups/failed-airtime-top-ups",
          icon: "fa-solid fa-money-bill-transfer",
        },
      ],
    },
    { title: "Bins", href: "/admin/bins",  icon:"fa-solid fa-money-bill-transfer", },
    { title: "Replay", href: "/admin/replay",  icon:"fa-solid fa-money-bill-transfer", },
    {
      title: "Refund",
      href: "#",
      icon: "fa-solid fa-money-bill-transfer",
      submenu: [
        {
          title: "Cancelled Transactions",
          href: "/admin/refund-transaction/cancelled-transactions",
          icon: "fa-solid fa-money-bill-transfer",
        },
        {
          title: "Refund Registered Transactions",
          href: "/admin/refund-transaction/refund-registered-transactions",
          icon: "fa-solid fa-money-bill-transfer",
        },
        {
          title: "Refunded  Transactions",
          href: "/admin/refund-transaction/refunded-transactions",
          icon: "fa-solid fa-money-bill-transfer",
        },

      ],
    },

    { title: "Partner", href: "/admin/partner", icon: "fa-solid fa-users" },
    { title: "Operator list", href: "/admin/operator-management", icon: "fa-solid fa-users" },

    {
      title: "Settings",
      href: "#",
      icon: "fa-solid fa-gear",
      submenu: [
        { title: "Exchange Rate", href: "/admin/exchange-rate", icon: "fa-solid fa-gear" },
        { title: "Transaction Config", href: "/admin/transaction-config", icon: "fa-solid fa-gear" },
        { title: "Transaction Fees", href: "/admin/transaction-fees", icon: "fa-solid fa-gear" },
        { title: "Change password", href: "/admin/change-password", icon: "fa-solid fa-gear" },
      ],
    },

    {
      title: "Money Transfer",
      href: "#",
      icon: "fa-solid fa-gear",
      submenu: [
        { title: "City", href: "/admin/city", icon: "fa-solid fa-gear" },
        { title: "Purpose of Transfer", href: "/admin/purpose", icon: "fa-solid fa-gear" },
      ],
    },
  ];

  // Simplified menu for OPERATOR role
  const sidebarElement: SidebarItem[] = useMemo(() => {
    if (session?.user?.usertype === "OPERATOR") {
      return [
        { title: "Customer list", href: "/admin/customers", icon: "fa-solid fa-users" },

        {
          title: "Transactions",
          href: "#",
          icon: "fa-solid fa-money-bill-transfer",
          submenu: [
            {
              title: "Airtime/Electricity",
              href: "/admin/user-transaction",
              icon: "fa-solid fa-money-bill-transfer",
            },
            {
              title: "Send Money",
              href: "/admin/user-transaction/send-money",
              icon: "fa-solid fa-money-bill-transfer",
            },
            {
              title: "Cards Approval",
              href: "/admin/cards-approval",
              icon: "fa-solid fa-money-bill-transfer",
            }
          ],
        },
        { title: "Bins", href: "/admin/bins",  icon:"fa-solid fa-money-bill-transfer", },
        {
          title: "Failed Top Ups ",
          href: "#",
          icon: "fa-solid fa-money-bill-transfer",
          submenu: [
            {
              title: "Failed Electricity",
              href: "/admin/failed-top-ups/failed-electricity-top-ups",
              icon: "fa-solid fa-money-bill-transfer",
            },
            {
              title: "Failed Airtime",
              href: "/admin/failed-top-ups/failed-airtime-top-ups",
              icon: "fa-solid fa-money-bill-transfer",
            },
          ],
        },
    
        {
          title: "Refund",
          href: "#",
          icon: "fa-solid fa-money-bill-transfer",
          submenu: [
            {
              title: "Cancelled Transactions",
              href: "/admin/refund-transaction/cancelled-transactions",
              icon: "fa-solid fa-money-bill-transfer",
            },
            {
              title: "Refund Registered Transactions",
              href: "/admin/refund-transaction/refund-registered-transactions",
              icon: "fa-solid fa-money-bill-transfer",
            },
            {
              title: "Refunded  Transactions",
              href: "/admin/refund-transaction/refunded-transactions",
              icon: "fa-solid fa-money-bill-transfer",
            },
    
          ],
        },
      ];
    }
    return allSidebarElements;
  }, [session?.user?.usertype]);

  // Dropdown open state keyed by parent title
  const [open, setOpen] = useState<Record<string, boolean>>({});

  // Open any parent whose child is currently active
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    sidebarElement.forEach((item) => {
      if (item.submenu?.length && isGroupActive(pathname, item.submenu)) {
        initial[item.title] = true;
      }
    });
    setOpen((prev) => ({ ...prev, ...initial }));
  }, [pathname, sidebarElement]);

  function toggle(title: string) {
    setOpen((p) => ({ ...p, [title]: !p[title] }));
  }

  // Optional: fake loader for simple links
  const handleFakeLoader =
    (href: string, hasSubmenu: boolean) =>
    (e: React.MouseEvent) => {
      if (hasSubmenu) return; // normal behavior for dropdown buttons
      e.preventDefault();
      try {
        (withLoader as unknown as (() => void))?.();
      } catch {
        // ignore
      }
      router.push(href);
    };

  return (
    <aside className="left_pannel origin-top-left 2xl:w-[285px] md:w-[250px] w-[250px] bg-white py-[20px] 2xl:px-[20px] md:px-[10px] px-[10px] flex flex-col lg:justify-between justify-start fixed h-screen left-[-250px] lg:left-0 top-0 z-50">
      <div>
        <h1 className="2xl:mb-16 md:mb-7 mb-7">
          <Link href="/" className="lg:mx-auto 2xl:max-w-[238px] lg:max-w-[180px] max-w-[125px] block">
            <img src="/images/logo.png" alt="Senditoo Logo" />
          </Link>
        </h1>

        <div className="px-[15px] h-[calc(100vh-280px)] overflow-y-auto overflow-x-hidden scroll-smooth">
          <nav className="flex flex-col xl:gap-[10px] gap-[5px] pr-[5px] overflow-auto side_menu_height">
            {sidebarElement.map((item) => {
              const hasSub = !!item.submenu?.length;
              const parentActive = hasSub
                ? isGroupActive(pathname, item.submenu)
                : isExact(pathname, item.href);

              // Simple item
              if (!hasSub) {
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    onClick={handleFakeLoader(item.href, false)}
                    className={[
                      "group w-full flex items-center lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[16px] lg:text-[14px] text-[13px] font-normal transition-all duration-300 ease-in-out",
                      parentActive
                        ? "bg-[#6634B1] text-white"
                        : "bg-white text-[#535353] hover:bg-[#6634B1] hover:text-white",
                    ].join(" ")}
                  >
                    <span className="w-5 flex justify-center">
                      <i className={item.icon} aria-hidden />
                    </span>
                    <span className="font-normal ml-3">{item.title}</span>
                  </Link>
                );
              }

              // Dropdown parent
              const isOpen = !!open[item.title] || parentActive;

              return (
                <div key={item.title} className="dropdown">
                  <button
                    type="button"
                    onClick={() => toggle(item.title)}
                    className={[
                      "dropdown-toggle group w-full flex items-center lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[16px] lg:text-[14px] text-[13px] font-normal transition-all duration-300 ease-in-out",
                      isOpen
                        ? "bg-[#6634B1] text-white"
                        : "bg-white text-[#535353] hover:bg-[#6634B1] hover:text-white",
                    ].join(" ")}
                    aria-expanded={isOpen ? "true" : "false"}
                    aria-controls={`submenu-${item.title}`}
                  >
                    <span className="w-5 flex justify-center">
                      <i className={item.icon} aria-hidden />
                    </span>
                    <span className="font-normal ml-3">{item.title}</span>

                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className={[
                        "w-4 h-4 transition-transform duration-300 ml-auto",
                        isOpen ? "rotate-180" : "rotate-0",
                      ].join(" ")}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  <div
                    id={`submenu-${item.title}`}
                    className={[
                      "dropdown-menu flex flex-col mt-2 gap-3 rounded-[10px] p-[10px]",
                      isOpen ? "bg-[#DCC4FF]" : "hidden bg-[#DCC4FF]",
                    ].join(" ")}
                  >
                    {item.submenu!.map((sub) => {
                      const subActive = isExact(pathname, sub.href); // exact match only
                      return (
                        <Link
                          key={sub.title}
                          href={sub.href}
                          className={[
                            "text-[14px] rounded-md py-1 transition-colors",
                            subActive ? "text-[#6634B1]" : "text-black hover:text-[#6634B1]",
                          ].join(" ")}
                        >
                          <span className="inline-flex items-center gap-2">
                            <i className={sub.icon} aria-hidden />
                            {sub.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom actions */}
      <div className="xl:space-y-[20px] space-y-[10px] xl:mt-0 mt-[10px]">
        <Link
          href="/admin/change-password"
          onClick={handleFakeLoader("/admin/change-password", false)}
          className="group flex items-center space-x-2 bg-white lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-white transition-all duration-300 ease-in-out"
        >
          <span className="w-5 flex justify-center">
            <i className="fa-solid fa-rotate-right" aria-hidden />
          </span>
          <span>Reset Password</span>
        </Link>

        <button
          className="logout-btn group w-full text-left flex items-center space-x-3 bg-white lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-white transition-all duration-300 ease-in-out"
          onClick={() => signOut({ callbackUrl: "/admin/login" })}
        >
          <span className="w-5 flex justify-center">
            <i className="fa-solid fa-right-from-bracket" aria-hidden />
          </span>
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}
