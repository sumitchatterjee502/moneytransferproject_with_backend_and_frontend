"use client"
import { ArrowLeftIcon, ChevronLeftIcon } from "@heroicons/react/24/outline";
import React, { useEffect, useRef, useState } from "react";
import UpdateProfileImage from "./_components/updateProfileImage";
import { useSession } from "next-auth/react";
import axios from "@/utils/axios";
import axiosInstance from "@/utils/axios";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";

type Profile = {
    firstname?: string;
    lastname?: string;
    dob?: string;
    email?: string;
    mobile?: string;
    addressone?: string;
    addresstwo?: string;
    city?: string;
    country?: string;
    postalcode?: string;
    countryCode?: string;
    [key: string]: any;
} | null;

const UpdateProfilePage: React.FC<Profile> = () => {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [profile, setProfile] = useState<Profile>(null);
    const hasFetched = useRef(false); // Add this
    
    useEffect(() => {
        if (status !== "authenticated") return;
        if (!session?.user?.userId || !session?.user?.token) return;
        if (hasFetched.current) return; // Prevent multiple calls
        const fetchProfile = async () => {
            hasFetched.current = true; // Set flag
            try {
                const response = await axiosInstance.post(
                    "/users/fetch-profile",
                    { userId: session.user.userId },
                    {
                        headers: {
                            Authorization: `Bearer ${session.user.token}`,
                        },
                        validateStatus: () => true,
                    }
                );
                if (response.status > 400) {
                    router.push("/signin");
                    return;
                }
                const resData = response.data;
                if (resData?.error) {
                    toast.error(resData?.message || "Failed to reset password.");
                } else {
                    setProfile(response?.data?.responseData[0]);
                    toast.success(resData?.message);
                }
            } catch (error: any) {
                hasFetched.current = false; // Reset on error
                if (error?.response?.status > 400) {
                    router.push("/signin");
                }
            }
        };
        fetchProfile();
    }, [session, status]);

    return (
        <>
            <div className="2xl:pt-[40px] lg:pt-[20px] pt-[60px] 2xl:pb-[100px] lg:pb-[50px] pb-[70px] 2xl:px-[50px] px-[0]">
                <div className="2xl:mb-[30px] lg:mb-[20px] mb-[15px] lg:block hidden">
                    <h2 className="2xl:text-[28px] lg:text-[26px] text-[#000] mb-[10px] font-semibold flex items-center 2xl:gap-[50px] lg:gap-[20px]">
                        <Link href="/profile" className="2xl:w-[72px] w-[60px]  2xl:h-[72px] h-[60px] flex items-center justify-center shadow-sm bg-white rounded-full 2xl:text-[28px] text-[22px] cursor-pointer">
                            <ArrowLeftIcon className="w-6 h-6"/>
                        </Link>
                        Edit Profile
                    </h2>
                </div>
                <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
                    <Link href="/profile" className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
                        <ChevronLeftIcon className="w-6 h-6" />
                    </Link>
                    <h2 className="text-center text-[18px] text-[#000] font-semibold">Edit Profile</h2>
                </div>
                {/* @ts-expect-error: UpdateProfileImage may not accept profile prop */}
                <UpdateProfileImage profile={profile} />
            </div>
        </>
    );
};

export default UpdateProfilePage;