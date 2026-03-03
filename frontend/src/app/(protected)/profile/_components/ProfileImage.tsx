import React, { useEffect, useState } from "react"
import Image from "next/image";
import { PencilIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

interface UserProfileprofile {
    profile: {
        username?: string;
        firstname?: string;
        lastname?: string;
        email?: string;
        mobile?: string;
        usertype?: number;
        dob?: string;
        addressone?: string;
        addresstwo?: string;
        city?: string;
        country?: string;
        postalcode?: string;
        file_name?: string;
        filePath?: string;
    };
}

const ProfileImage: React.FC<UserProfileprofile> = ({profile}) => {
    // State to handle image source with fallback
    const [imageSrc, setImageSrc] = useState(profile?.filePath || "/images/prof_img.jpg");
    const [imageError, setImageError] = useState(false);
    
    useEffect(() => {
        setImageSrc(profile?.filePath || "/images/prof_img.jpg");
    }, [profile]);
    // Handle image load error
    const handleImageError = () => {
        setImageError(true);
        setImageSrc("/images/prof_img.jpg");
    };
    
    return(
        <>
            <div className="flex sm:flex-row flex-col justify-between items-center mb-[20px] 2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full sm:gap-[0] gap-[20px]">
                <div className="flex sm:flex-row flex-col items-center gap-[15px] sm:justify-start justify-center">
                    <figure className="lg:w-[90px] w-[70px] lg:h-[90px] h-[70px] rounded-full overflow-hidden">
                        {/* Fixed Image component with proper error handling */}
                        {!imageError && imageSrc.startsWith('http') ? (
                            <Image
                                className="w-full h-full object-cover"
                                src={imageSrc}
                                alt="Profile Picture"
                                width={90}
                                height={90}
                                onError={handleImageError}
                                onLoadingComplete={(result) => {
                                    if (result.naturalWidth === 0) {
                                        handleImageError();
                                    }
                                }}
                            />
                        ) : (
                            <Image
                                className="w-full h-full object-cover"
                                src={imageError ? "/images/prof_img.png" : imageSrc}
                                alt="Profile Pictureaaa"
                                width={90}
                                height={90}
                                unoptimized={true}
                            />
                        )}
                    </figure>
                    <div className="sm:text-left text-center">
                        <p className="2xl:text-[24px] lg:text-[20px] md:text-[18px] text-[18px] leading-[100%] text-[#000] font-semibold break-all">
                            {profile?.firstname ? profile.firstname.charAt(0).toUpperCase() + profile.firstname.slice(1) : ""} {profile?.lastname ? profile.lastname.charAt(0).toUpperCase() + profile.lastname.slice(1) : ""}
                        </p>
                        <p className="2xl:text-[20px] lg:text-[18px] md:text-[16px] text-[14px] leading-[100%] text-[#535353] break-all mt-[10px]">
                            {profile?.email || ""}
                        </p>
                    </div>
                </div>
                <Link
                    href="/update-profile"
                    className="2xl:h-[60px] lg:h-[55px] md:h-[50px] h-[45px] rounded-[10px] bg-[#6634B1] text-[#fff] 2xl:text-[18px] lg:text-[16px] md:text-[14px] text-[13px] flex items-center justify-center gap-[10px] 2xl:py-[15px] lg:py-[10px] py-[7px] 2xl:px-[30px] lg:px-[20px] px-[16px] cursor-pointer transition-all duration-300 ease-in-out hover:bg-[#ee34b1]"
                >
                    <span>
                        <PencilIcon className="w-6 h-6"/>
                    </span>
                    Update Profile
                </Link>
            </div>
        </>
    )
}

export default ProfileImage