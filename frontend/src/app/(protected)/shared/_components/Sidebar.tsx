"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useWithLoader } from "@/lib/hooks/use-with-loader";

const Loader = () => (
    <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-[9999]">
        <div className="w-12 h-12 border-4 border-[#6634B1] border-t-transparent rounded-full animate-spin"></div>
    </div>
);

const Sidebar: React.FC = () => {
    const pathname = usePathname();
    const router = useRouter();
    const withLoader = useWithLoader();

    // Navigation with loader
    const handleNav = (href: string) => withLoader((e: React.MouseEvent) => {
        e.preventDefault();
        router.push(href);
        return new Promise((resolve) => setTimeout(resolve, 2000));
    });

    // Sign out with loader
    const handleSignOut = withLoader((e: React.MouseEvent) => {
        e.preventDefault();
        signOut({ callbackUrl: "/signin" });
    });

    // Simulate loader for dummy links
    const handleFakeLoader = withLoader((e: React.MouseEvent) => {
        e.preventDefault();
        return new Promise((resolve) => setTimeout(resolve, 1000));
    });

    return (
        <>
            {/* Loader is now handled globally by useWithLoader */}
            <aside
                className="left_pannel origin-top-left 2xl:w-[285px] md:w-[250px] w-[250px]  bg-white py-[20px]  2xl:px-[30px] md:px-[10px] px-[10px] flex flex-col lg:justify-between justify-start fixed h-screen fixed left-[-250px] lg:left-0 top-0 z-50 "
            >
                <div>
                    <h1 className="2xl:mb-16 md:mb-7 mb-7">
                        <Link href="/dashboard" className="lg:mx-auto 2xl:max-w-[238px] lg:max-w-[180px] max-w-[125px] block" onClick={handleNav("/dashboard")}>
                            <Image
                                src="/images/logo.png"
                                alt="Senditoo Logo"
                                width={825}
                                height={600}
                                className="w-full h-auto"
                            />
                        </Link>
                    </h1>
                    <nav className="flex flex-col xl:gap-[20px] gap-[10px]">
                        <Link
                            href="/dashboard"
                            className={`group flex items-center space-x-3 ${pathname === "/dashboard"
                                ? "text-white bg-[#6634B1]"
                                : "text-[#535353] bg-white"
                                } lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out`}
                            onClick={handleNav("/dashboard")}
                        >
                            <span>
                                {pathname === "/dashboard" ? (
                                    <Image
                                        src="/images/home_hov.png"
                                        alt=""
                                        width={18}
                                        height={18}
                                        className="w-[18px] h-[18px]"
                                    />
                                ) : (
                                    <Image
                                        src="/images/home.png"
                                        alt=""
                                        width={18}
                                        height={18}
                                        className="w-[18px] h-[18px]"
                                    />
                                )}
                            </span>
                            <span className="font-normal">Home</span>
                        </Link>
                        <Link href="/send-money"
                            className={`group flex items-center space-x-3 ${pathname === "/send-money"
                                ? "text-white bg-[#6634B1]"
                                : "text-[#535353] bg-white"
                                } lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out`}
                            onClick={handleNav("/send-money")}
                        >
                            <span>
                                {pathname === "/send-money" ? (
                                    <Image
                                        src="/images/money_hov.png"
                                        alt=""
                                        className="w-[22px] h-[22px]"
                                        width={22}
                                        height={22}
                                    />
                                ) : (
                                    <Image
                                        src="/images/money.png"
                                        alt=""
                                        className="w-[22px] h-[22px]"
                                        width={22}
                                        height={22}
                                    />
                                )}
                            </span>
                            <span className="font-normal">Send Money</span>
                        </Link>
                        <Link
                            href="/send-airtime"
                            className={`group flex items-center space-x-3 ${pathname === "/send-airtime"
                                ? "text-white bg-[#6634B1]"
                                : "text-[#535353] bg-white"
                                } lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out`}
                            onClick={handleNav("/send-airtime")}
                        >
                            <span>
                                {pathname === "/send-airtime" ? (
                                    <Image
                                        src="/images/air_hov.png"
                                        alt=""
                                        className="w-[22px] h-[22px]"
                                        width={22}
                                        height={22}
                                    />
                                ) : (
                                    <Image
                                        src="/images/air.png"
                                        alt=""
                                        className="w-[22px] h-[22px]"
                                        width={22}
                                        height={22}
                                    />
                                )
                                }
                            </span>
                            <span className="font-normal">Send Airtime</span>
                        </Link>
                        <Link
                            href="/electricity-bill"
                            className={`group flex items-center space-x-3 ${pathname === "/electricity-bill"
                                ? "text-white bg-[#6634B1]"
                                : "text-[#535353] bg-white"
                                } lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out`}
                            onClick={handleNav("/electricity-bill")}
                        >
                            <span>
                                {pathname === "/electricity-bill" ? (
                                    <Image
                                        src="/images/eb_hov.png"
                                        alt=""
                                        className="w-[22px] h-[22px]"
                                        width={22}
                                        height={22}
                                    />
                                ) : (
                                    <Image
                                        src="/images/eb.png"
                                        alt=""
                                        className="w-[21px] h-[21px]"
                                        width={21}
                                        height={21}
                                    />
                                )}

                            </span>
                            <span className="font-normal">Buy Electricity</span>
                        </Link>
                    </nav>
                    <div
                        className="lg:pt-[20px] pt-[10px] lg:mt-[40px] mt-[20px] border-t border-[#E9E9E9] xl:space-y-[20px] space-y-[10px] lg:hidden block">
                        <Link href="/profile"
                            className="group flex items-center space-x-3 bg-[#fff] px-[5px] py-[10px] rounded-[10px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out"
                            onClick={handleNav("/profile")}
                        >
                            <span>
                                <img src="images/user.png" alt="" className="default-icon block group-hover:hidden" />
                                <img src="images/user_hov.png" alt="" className="active-icon hidden group-hover:block active:block" />
                            </span>
                            <span className="font-normal">View Profile</span>
                        </Link>
                        <Link href="#"
                            className="group flex items-center space-x-3 bg-[#fff] px-[5px] py-[10px] rounded-[10px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out"
                            onClick={handleFakeLoader}
                        >
                            <span>
                                <img src="images/kyc.png" alt="" className="default-icon block group-hover:hidden" />
                                <img src="images/kyc_hov.png" alt="" className="active-icon hidden group-hover:block active:block" />
                            </span>
                            <span className="font-normal">Add KYC for Sending money</span>
                        </Link>
                        <Link href="#"
                            className="group flex items-center space-x-3  bg-[#fff] px-[5px] py-[10px] rounded-[10px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out"
                            onClick={handleFakeLoader}
                        >
                            <span>
                                <img src="images/histry.png" alt="" className="default-icon block group-hover:hidden" />
                                <img src="images/hstry_hov.png" alt="" className="active-icon hidden group-hover:block active:block" />
                            </span>
                            <span className="font-normal">View Transaction History</span>
                        </Link>
                    </div>
                </div>
                <div className=" xl:space-y-[20px] space-y-[10px] xl:mt-[0px] mt-[10px]">
                    <Link href="/change-password"
                        className="group flex items-center space-x-3 bg-[#fff] lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out"
                        onClick={handleNav("/change-password")}
                    >
                        <span>
                            <img src="images/refresh.png" alt="" className="default-icon block group-hover:hidden" />
                            <img src="images/refresh_hov.png" alt="" className="active-icon hidden group-hover:block active:block" />
                        </span>
                        <span>Reset Password</span>
                    </Link>
                    <Link
                        href="#"
                        className="group flex items-center space-x-3 bg-[#fff] lg:px-[15px] py-[10px] px-[5px] rounded-[10px] 2xl:text-[18px] lg:text-[16px] text-[14px] font-normal text-[#535353] hover:bg-[#6634B1] hover:text-[#fff] transition-all duration-300 ease-in-out"
                        onClick={handleSignOut}
                    >
                        <span>
                            <img src="images/log.png" alt="" className="default-icon block group-hover:hidden" />
                            <img src="images/log_hov.png" alt="" className="active-icon hidden group-hover:block active:block" />
                        </span>
                        <span>Log out</span>
                    </Link>
                </div>
            </aside>
        </>
    )
}

export default Sidebar