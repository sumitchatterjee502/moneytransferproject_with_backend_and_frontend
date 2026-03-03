"use client"
import ProfileImage from "./_components/ProfileImage";
import UserProfile from "./_components/UserProfile";
import { useSession } from "next-auth/react";
import axios from "@/utils/axios"; 
import axiosInstance from "@/utils/axios";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";

type Profile = {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    postalCode?: string;
    filePath?:string;
    // Add other fields as needed based on your API response
    [key: string]: any;
} | null;

export default function ProfilePage() {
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
            <div className="2xl:pt-[40px] lg:pt-[20px] pt-[60px] 2xl:pb-[100px] lg:pb-[50px] pb-[25px] 2xl:px-[50px] px-[0]">
                <div className="2xl:mb-[30px] lg:mb-[20px] mb-[15px] lg:block hidden">
                    <h2 className="2xl:text-[28px] lg:text-[26px] text-[#000] mb-[10px] font-semibold">My Profile</h2>
                </div>
                <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
                    <Link href='/dashboard' className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
                        <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
                    </Link>
                    <h2 className="text-center text-[18px] text-[#000] font-semibold">My Profile</h2>
                </div>
                {/* @ts-expect-error: ProfileImage/UserProfile may not accept profile prop */}
                <ProfileImage profile={profile} images={profile?.filePath} />
                {/* @ts-expect-error: UserProfile may not accept profile prop */}
                <UserProfile profile={profile}/>
            </div>
        </>
    );
}