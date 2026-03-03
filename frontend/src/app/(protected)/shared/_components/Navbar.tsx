'use client'
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

const Navbar: React.FC = () => {
    const { data: session, status } = useSession();
    const [isClient, setIsClient] = useState(false);

    const usermobile: string | undefined = session?.user?.mobile ?? '';
    const userName: string | undefined = session?.user?.name ?? '';
    const countryCode: string | undefined = session?.user?.countryCode ?? '';
    const imageSrc: string | undefined = session?.user?.image ?? '';

    // Ensure component only renders client-specific content after hydration
    useEffect(() => {
        setIsClient(true);
    }, []);

    useEffect(() => {
        if (!isClient) return;

        // Hide dropdown when clicking outside
        const handleClick = (e: MouseEvent) => {
            const dropdown = document.getElementById('profileDropdown') as HTMLElement | null;
            const profile = document.querySelector('[data-profile-trigger]') as HTMLElement | null;
            if (profile && dropdown && !profile.contains(e.target as Node) && !dropdown.contains(e.target as Node)) {
                dropdown.classList.add('hidden');
            }
        };
        document.addEventListener('click', handleClick);

        // Toggle menu_active class on body when .mob_trigger is clicked
        const mobTrigger = document.querySelector(".mob_trigger") as HTMLElement | null;
        const handleMobTrigger = () => {
            document.body.classList.toggle("menu_active");
        };
        if (mobTrigger) {
            mobTrigger.addEventListener("click", handleMobTrigger);
            document.addEventListener("click", (e) => {
                if (!mobTrigger.contains(e.target as Node)) {
                    document.body.classList.remove("menu_active");
                }
            });
        }

        // Cleanup
        return () => {
            document.removeEventListener('click', handleClick);

            if (mobTrigger) {
                mobTrigger.removeEventListener("click", handleMobTrigger);
            }
        };
    }, [isClient]);

    const toggleDropdown = (): void => {
        const dropdown = document.getElementById('profileDropdown');
        if (dropdown) {
            dropdown.classList.toggle('hidden');
        }
    };
    const closeDropdown = () => {
        const dropdown = document.getElementById('profileDropdown');
        if (dropdown && !dropdown.classList.contains('hidden')) {
            dropdown.classList.add('hidden');
        }
    };
    // Show loading state during SSR and initial client render
    if (!isClient || status === "loading") {
        return (
            <div className="flex justify-between items-center fixed top-0 2xl:left-[285px] lg:left-[250px] left-[0] right-0 bg-white xl:py-[25px] lg:py-[15px] py-[10px] pl-[20px] 2xl:pr-[90px] pr-[20px] shadow-sm z-30">
                <div className="flex items-center justify-between w-full lg:hidden">
                    <Link href="#" className="max-w-[120px] block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="images/logo.png" alt="Senditoo Logo" />
                    </Link>
                    <div className="mob_trigger w-[33px] h-[33px] rounded-[5px] bg-[#F5F5F5] flex flex-col items-center justify-center cursor-pointer space-y-[4px]">
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                    </div>
                </div>

                <div className="relative hidden lg:block ml-auto">
                    <div className="flex items-center gap-[15px]">
                        <div className="text-right">
                            <div className="w-24 h-5 bg-gray-200 animate-pulse rounded"></div>
                            <div className="w-20 h-4 bg-gray-200 animate-pulse rounded mt-1"></div>
                        </div>
                        <span className="w-[54px] h-[54px] rounded-full bg-gray-200 animate-pulse"></span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="flex justify-between items-center fixed top-0 2xl:left-[285px] lg:left-[250px] left-[0] right-0 bg-white xl:py-[25px] lg:py-[15px] py-[10px] pl-[20px] 2xl:pr-[90px] pr-[20px] shadow-sm z-30">
                <div className="flex items-center justify-between w-full lg:hidden">
                    <Link href="#" className="max-w-[120px] block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="images/logo.png" alt="Senditoo Logo" />
                    </Link>
                    <div className="mob_trigger w-[33px] h-[33px] rounded-[5px] bg-[#F5F5F5] flex flex-col items-center justify-center cursor-pointer space-y-[4px]">
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                        <span className="w-[19px] rounded-[30px] bg-[#000] h-[3px]"></span>
                    </div>
                </div>

                <div className="relative hidden lg:block ml-auto">
                    <div
                        onClick={toggleDropdown}
                        data-profile-trigger
                        className="flex items-center gap-[15px] cursor-pointer"
                    >
                        <div className="text-right">
                            <p className="text-[18px] font-semibold text-[#535353]">
                                Welcome {userName ? userName.charAt(0).toUpperCase() + userName.slice(1) : 'User'}
                            </p>
                            <p className="text-[16px] text-[#EE34B1]">
                                {usermobile ? `(${countryCode}) ${usermobile}` : ''}
                            </p>
                        </div>
                        <span className="w-[54px] h-[54px] rounded-full overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {/* <img src="images/thumb.png" alt="User" /> */}
                            <Image
                                className="w-full h-full object-cover"
                                src={imageSrc ? imageSrc : "/images/prof_img.jpg"}
                                alt="Profile Picturea"
                                width={10}
                                height={10}
                                unoptimized={true}
                            />
                        </span>
                    </div>

                    <div
                        id="profileDropdown"
                        className="px-[10px] py-[20px] hidden absolute right-0 mt-2 w-[250px] bg-white shadow-lg rounded-[10px] z-50 shadow-sm"
                    >
                        <ul className="text-sm text-gray-700">
                            <li className="mb-[5px]">
                                <Link
                                    href="/profile"
                                    className="block p-[10px] hover:bg-[#6634B1] text-[16px] text-[#000] hover:text-[#fff] rounded-[10px]"
                                    onClick={closeDropdown}
                                >
                                    View Profile
                                </Link>
                            </li>
                            <li className="mb-[5px]">
                                <Link
                                    href="/update-kyc"
                                    className="block p-[10px] hover:bg-[#6634B1] text-[16px] text-[#000] hover:text-[#fff] rounded-[10px]"
                                    onClick={closeDropdown}
                                >
                                    Add KYC for Sending money
                                </Link>
                            </li>
                            <li className="mb-[5px]">
                                <Link
                                    href="/change-password"
                                    className="block p-[10px] hover:bg-[#6634B1] text-[16px] text-[#000] hover:text-[#fff] rounded-[10px]"
                                    onClick={closeDropdown}
                                >
                                    Change Password
                                </Link>
                            </li>
                            <li className="mb-[5px]">
                                <Link
                                    href="/transaction-history"
                                    className="block p-[10px] hover:bg-[#6634B1] text-[16px] text-[#000] hover:text-[#fff] rounded-[10px]"
                                    onClick={closeDropdown}
                                >
                                    View Transaction History
                                </Link>
                            </li>
                            <li className="mb-[5px]">
                                <Link
                                    href="#"
                                    className="block p-[10px] hover:bg-[#6634B1] text-[16px] text-[#000] hover:text-[#fff] rounded-[10px]"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        closeDropdown();
                                        signOut({ callbackUrl: "/signin" });
                                    }}
                                >
                                    Logout
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Navbar;