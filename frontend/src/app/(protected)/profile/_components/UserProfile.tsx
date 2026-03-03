
import React from "react"
import Image from "next/image";

interface UserProfileprofile {
    profile: {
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
        // add other fields as needed
    };
}

const UserProfile: React.FC<UserProfileprofile> = ({ profile }) => {

    return (
        <>
            <div className="flex flex-col gap-[20px]">
                <div className="2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full">
                    <h3 className="2xl:text-[32px] lg:text-[26px] md:text-[20px] text-[16px] font-semibold 2xl:mb-[40px] lg:mb-[30px] mb-[20px] text-[#000]">
                        Personal Information
                    </h3>
                    <div className="grid md:grid-cols-3 grid-cols-2 gap-x-[20px] md:gap-y-[40px] gap-y-[20px]">
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                First Name
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {profile?.firstname ? profile.firstname.charAt(0).toUpperCase() + profile.firstname.slice(1) : '--'}
                            </p>
                        </div>
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Last Name
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {profile?.lastname ? profile.lastname.charAt(0).toUpperCase() + profile.lastname.slice(1) : '--'}
                            </p>
                        </div>
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Date of birth
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { dob?: string })?.dob || '--'}
                            </p>
                        </div>
                        <div className="sm:block hidden">
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Email Address
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { email?: string })?.email || ''}
                            </p>
                        </div>
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Country Code
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { countryCode?: string })?.countryCode || '--'}
                            </p>
                        </div>
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Phone Number
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { mobile?: string })?.mobile || '--'}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full">
                    <h3 className="2xl:text-[32px] lg:text-[26px] md:text-[20px] text-[16px] font-semibold 2xl:mb-[40px] lg:mb-[30px] mb-[20px] text-[#000]">
                        Address
                    </h3>
                    <div className="grid md:grid-cols-4 grid-cols-2  lg:gap-x-[40px] gap-x-[20px] md:gap-y-[40px] gap-y-[20px]">
                        <div className="md:col-span-1 col-span-2">
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Full Address
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {profile?.addressone ? profile.addressone.charAt(0).toUpperCase() + profile.addressone.slice(1) : '--'}
                            </p>
                        </div>

                        <div className="md:col-span-1 col-span-2">
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Address Line 2
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {profile?.addresstwo ? profile.addresstwo.charAt(0).toUpperCase() + profile.addresstwo.slice(1) : '--'}
                            </p>
                        </div>

                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                City
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {profile?.city ? profile.city.charAt(0).toUpperCase() + profile.city.slice(1) : '--'}
                            </p>
                        </div>
                        <div>
                            <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Country
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { country?: string })?.country || '--'}
                            </p>
                        </div>
                        <div>
                            <label  className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                Postal Code
                            </label>
                            <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] font-semibold w-fit break-all">
                                {(profile as { postalcode?: string })?.postalcode || '--'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default UserProfile