'use client'
import { CameraIcon } from "@heroicons/react/24/outline"
import Image from "next/image"
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema } from "../_schemas/profile.schema";
import { useSession } from "next-auth/react";
import axios from "@/utils/axios";
import axiosInstance from "@/utils/axios";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import CountryCodeSelector from "@/app/(auth)/_components/CountryCodeSelector";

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
    filePath?: string;
    countryCode?: string;
    // add other fields as needed
};

interface UserProfileProfileProps {
    profile: Profile;
}

type FormState = {
    firstname: string;
    lastname: string;
    dob: string;
    email: string;
    mobile: string;
    addressone: string;
    addresstwo: string;
    city: string;
    country: string;
    postalcode: string;
    filePath: string;
    countryCode: string;
};

const getInitialFormValues = (profile?: Profile): FormState => ({
    firstname: profile?.firstname || "",
    lastname: profile?.lastname || "",
    dob: profile?.dob || "",
    email: profile?.email || "",
    mobile: profile?.mobile || "",
    addressone: profile?.addressone || "",
    addresstwo: profile?.addresstwo || "",
    city: profile?.city || "",
    country: profile?.country || "",
    postalcode: profile?.postalcode || "",
    filePath: profile?.filePath || "",
    countryCode: profile?.countryCode || "",
});

const UpdateProfileImage: React.FC<UserProfileProfileProps> = ({ profile }) => {
    const {update } = useSession(); 
    // Hydration fix: use state for defaultValues, set after mount
    const [formDefaults, setFormDefaults] = useState<FormState>(() => getInitialFormValues(profile));
    const [isMounted, setIsMounted] = useState(false);
    // Add state for managing the profile image
    const [imageSrc, setImageSrc] = useState(profile?.filePath || "/images/prof_img.jpg");

    useEffect(() => {
        setFormDefaults(getInitialFormValues(profile));
        setImageSrc(profile?.filePath || "/images/prof_img.jpg");
        setIsMounted(true);
    }, [profile]);

    const {
        register,
        handleSubmit,
        formState: { errors, isValid },
        reset,
        setValue,
        watch,
    } = useForm<FormState>({
        resolver: yupResolver(schema) as any,
        mode: "onChange",
        defaultValues: formDefaults,
    });

    // Reset form when formDefaults change (after hydrupdateation)
    useEffect(() => {
        reset(formDefaults);
    }, [formDefaults, reset]);

    const { data: session, status } = useSession();
    const router = useRouter();

    // Hydration fix: don't render until mounted and session is ready
    if (!isMounted || status === "loading") {
        return <div>Loading...</div>;
    }



const sessionUpdate = async () => {
    try {
      await update({
        profile_complete_status: 1,
      });
    } catch (error) {
      console.error("Failed to update session:", error);
    }
  };

    const onSubmit = async (data: FormState) => {
        try {
            const token = session?.user?.token;
            const userId = session?.user?.userId;
            const payload = {
                userId,
                emailId: data.email,
                dob: data.dob,
                addressone: data.addressone,
                addresstwo: data.addresstwo,
                city: data.city,
                country: data.country,
                postalCode: data.postalcode,
                countryCode: data.countryCode,
            };

            try {
                const response = await axiosInstance.post(
                    "/users/update-profile",
                    payload,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
                const resData = response.data;
                if (resData?.error) {
                    toast.error(resData?.message || "Failed to reset password.");
                } else {
                    toast.success(resData?.message);
                    sessionUpdate(); // Update the session to reflect changes
                    router.push('/profile')
                }
            } catch (error: any) {
                if (error?.response?.status === 401) {
                    router.push('/signin');
                } else {
                    toast.error(
                        error?.response?.data?.message || "Failed to change password."
                    );
                }
            }

        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || error?.message || "Something went wrong"
            );
        }
    }

    const uploadProfilePic = async (event: React.ChangeEvent<HTMLInputElement>) => {
        try {
            const userId = session?.user?.userId;
            const token = session?.user?.token;
            const file = event.target.files?.[0];
            if (!file) return;

            const formData = new FormData();
            formData.append("file", file);

            const response = await axiosInstance.post(
                `/users/upload-file?ref=${userId}`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "multipart/form-data",
                    },
                }
            );
            const resData = response.data;
            console.log("resData", resData);
            
            // Update the image src if upload is successful and returns a new path
            if (resData?.filePath) {
                setImageSrc(resData.filePath);
                // Also update the form value if you want to save it
                setValue("filePath", resData.filePath);
                toast.success("Profile picture updated successfully!");
            }
            
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || error?.message || "Something went wrong"
            );
        }
    }

    // Handle image load error
    const handleImageError = () => {
        setImageSrc("/images/prof_img.jpg");
    };
    
    return (
        <>
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="flex sm:flex-row flex-col justify-between items-center mb-[20px] 2xl:p-[50px] lg:p-[25px] p-[20px]  rounded-[10px] shadow-lg bg-white w-full sm:gap-[0] gap-[20px]">
                    <div className="flex sm:flex-row flex-col items-center gap-[15px] sm:justify-start justify-center">
                        <figure className="lg:w-[90px] w-[70px] lg:h-[90px] h-[70px] rounded-full overflow-hidden">
                            <Image
                                className="w-full h-full object-cover"
                                src={imageSrc}
                                alt="Profile Picture"
                                width={400}
                                height={400}
                                priority
                                onError={handleImageError}
                            />
                        </figure>
                    </div>
                    <input type="file" id="upload" className="hidden" onChange={uploadProfilePic} accept="image/*" />
                    <label htmlFor="upload" className="2xl:h-[60px] lg:h-[55px] md:h-[50px] h-[45px] rounded-[10px] sm:bg-white bg-[#6634B1] sm:border border-[#B2B2B2] border-0 sm:text-[#535353] text-[#fff]  hover:text-[#fff]  2xl:text-[18px] lg:text-[16px] md:text-[14px] text-[13px] flex items-center justify-center gap-[10px] 2xl:py-[15px] lg:py-[10px] py-[7px]  2xl:px-[30px] lg:px-[20px] px-[16px] cursor-pointer transition-all duration-300 ease-in-out hover:bg-[#ee34b1]">
                        <span>
                            <CameraIcon className="w-6 h-6" />
                        </span>
                        Change Picture
                    </label>
                </div>

                <div className="flex flex-col gap-[20px]">
                    <div className="2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full">
                        <h3 className="2xl:text-[32px] lg:text-[26px] md:text-[20px] text-[16px] font-semibold 2xl:mb-[40px] lg:mb-[30px] mb-[20px] text-[#000]">
                            Personal Information
                        </h3>
                        <div className="grid md:grid-cols-3 sm:grid-cols-2 grid-cols-1 2xl:gap-x-[40px] lg:gap-x-[20px] gap-x-[15px]  2xl:gap-y-[40px] lg:gap-y-[20px] sm:gap-y-[15px] gap-y-[10px]">
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    First Name
                                    {errors.firstname && (
                                        <p className="text-sm text-red-500 mt-1">{errors.firstname.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none bg-gray-100 cursor-not-allowed"
                                    {...register("firstname")}
                                    readOnly={true}
                                />
                            </div>
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Last Name
                                    {errors.lastname && (
                                        <p className="text-sm text-red-500 mt-1">{errors.lastname.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none bg-gray-100 cursor-not-allowed"
                                    {...register("lastname")}
                                    readOnly={true}
                                />
                            </div>
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Date of birth
                                    {errors.dob && (
                                        <p className="text-sm text-red-500 mt-1">{errors.dob.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="date"
                                    max={(() => {
                                        const d = new Date();
                                        d.setFullYear(d.getFullYear() - 10);
                                        return d.toISOString().slice(0, 10);
                                    })()}
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("dob")}
                                />
                            </div>
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Email Address
                                    {errors.email && (
                                        <p className="text-sm text-red-500 mt-1">{errors.email.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("email")}
                                />
                            </div>
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Phone Number
                                    {errors.mobile && (
                                        <p className="text-sm text-red-500 mt-1">{errors.mobile.message as string}</p>
                                    )}
                                    {errors.countryCode && (
                                        <p className="text-sm text-red-500 mt-1">{errors.countryCode.message as string}</p>
                                    )}
                                </label>
                                <div className="flex items-center gap-[15px] mb-2">
                                    <div className="relative w-[160px]">
                                        <CountryCodeSelector
                                            onSelectionChange={(dialCode: string) => setValue("countryCode", dialCode)}
                                            defaultValue={profile?.countryCode }
                                        />
                                    </div>
                                    <input
                                        type="tel"
                                        className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                        {...register("mobile")}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full">
                        <h3 className="2xl:text-[32px] lg:text-[26px] md:text-[20px] text-[16px] font-semibold 2xl:mb-[40px] lg:mb-[30px] mb-[20px] text-[#000]">
                            Address
                        </h3>
                        <div className="grid md:grid-cols-3 sm:grid-cols-2 grid-cols-1 2xl:gap-x-[40px] lg:gap-x-[20px] gap-x-[15px]  2xl:gap-y-[40px] lg:gap-y-[20px] sm:gap-y-[15px] gap-y-[10px]">
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Address Line 1
                                    {errors.addressone && (
                                        <p className="text-sm text-red-500 mt-1">{errors.addressone.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("addressone")}
                                />
                            </div>

                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Address Line 2
                                    {errors.addresstwo && (
                                        <p className="text-sm text-red-500 mt-1">{errors.addresstwo.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("addresstwo")}
                                />
                            </div>

                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    City
                                    {errors.city && (
                                        <p className="text-sm text-red-500 mt-1">{errors.city.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("city")}
                                />
                            </div>
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Postal Code
                                    {errors.postalcode && (
                                        <p className="text-sm text-red-500 mt-1">{errors.postalcode.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("postalcode")}
                                />
                            </div>
                            
                            <div>
                                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                                    Country
                                    {errors.country && (
                                        <p className="text-sm text-red-500 mt-1">{errors.country.message as string}</p>
                                    )}
                                </label>
                                <input
                                    type="text"
                                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                                    {...register("country")}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
                        <button
                            type="submit"
                            //disabled={!isValid}
                            className="2xl:h-[60px] lg:h-[55px] md:h-[50px] h-[45px] rounded-[10px] bg-[#6634B1] text-[#fff] 2xl:text-[18px] lg:text-[16px] md:text-[14px] text-[13px] flex items-center justify-center 2xl:py-[15px] lg:py-[10px] py-[7px]  2xl:px-[30px] lg:px-[20px] px-[16px] cursor-pointer transition-all duration-300 ease-in-out hover:bg-[#ee34b1] lg:w-auto w-full"
                        >
                            Save Change
                        </button>
                    </div>
                </div>
            </form>
        </>
    );
};

export default UpdateProfileImage;