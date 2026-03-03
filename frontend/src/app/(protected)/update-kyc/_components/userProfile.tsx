"use client";
import { CameraIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { useSession, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schema } from "../_schemas/profile.schema";
import axios from "@/utils/axios";
import axiosInstance from "@/utils/axios";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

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
});

const UpdateProfileImage: React.FC<UserProfileProfileProps> = ({ profile }) => {
    const { data: session, status,update } = useSession(); 
  // Hydration fix: use state for defaultValues, set after mount
  const [formDefaults, setFormDefaults] = useState<FormState>(() =>
    getInitialFormValues(profile)
  );
  const [isMounted, setIsMounted] = useState(false);
  // Add state for managing the profile image
  const [imageSrc, setImageSrc] = useState(
    profile?.filePath || "/images/prof_img.jpg"
  );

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

  // Reset form when formDefaults change (after hydration)
  useEffect(() => {
    reset(formDefaults);
  }, [formDefaults, reset]);

  const router = useRouter();

  // Hydration fix: don't render until mounted and session is ready
  if (!isMounted || status === "loading") {
    return <div>Loading...</div>;
  }

//   const onSubmit = async (data: FormState) => {
//     const { data: session } = useSession(); // Access the current session

//     if (!session) {
//       toast.error("You are not authenticated.");
//       router.push("/signin"); // Redirect to sign-in if the session doesn't exist
//       return;
//     }
//     try {
//       const token = session?.user?.token;
//       const userId = session?.user?.userId;
//       const payload = {
//         userId,
//         emailId: data.email,
//         dob: data.dob,
//         addressone: data.addressone,
//         addresstwo: data.addresstwo,
//         city: data.city,
//         country: data.country,
//         postalCode: data.postalcode,
//       };

//       try {
//         const response = await axios.post("/users/update-profile", payload, {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         });
//         const resData = response.data;
//         if (resData?.error) {
//           toast.error(resData?.message || "Failed to reset password.");
//         } else {
//           toast.success(resData?.message);
//           // Manually trigger session update by using NextAuth's signIn method
//           await signIn("credentials", {
//             redirect: false, // No redirect, just refresh the session
//             user: {
//               ...session?.user, // Spread the existing session data
//               profile_complete_status: 1, // Update the profile_complete_status here
//             },
//           });
//           router.push("/update-kyc");
//         }
//       } catch (error: any) {
//         if (error?.response?.status === 401) {
//           router.push("/signin");
//         } else {
//           toast.error(
//             error?.response?.data?.message || "Failed to change password."
//           );
//         }
//       }
//     } catch (error: any) {
//       toast.error(
//         error?.response?.data?.message ||
//           error?.message ||
//           "Something went wrong"
//       );
//     }
//   };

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
    // Check if the session is available
    if (!session) {
      toast.error("You are not authenticated.");
      router.push("/signin"); // Redirect to sign-in if session is not available
      return;
    }

    try {
      const token = session.user?.token; // Safe access to session user data
      const userId = session.user?.userId; // Safe access to session user data

      const payload = {
        userId,
        emailId: data.email,
        dob: data.dob,
        addressone: data.addressone,
        addresstwo: data.addresstwo,
        city: data.city,
        country: data.country,
        postalCode: Number(data.postalcode),
      };

      // Make the API call to update the profile
      const response = await axiosInstance.post("/users/update-profile", payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const resData = response.data;
      if (resData?.error) {
        // Display error toast if something goes wrong
        toast.error(resData?.message || "Failed to update profile.");
      } else {
        // On success, update the session and show a success toast
        toast.success(resData?.message);
        sessionUpdate(); // Update the session to reflect changes

        // Redirect to the next page (e.g., KYC page)
        router.push("/update-kyc");
      }
    } catch (error: any) {
      // Handle errors and display appropriate messages
      if (error?.response?.status === 401) {
        // If unauthorized, redirect to sign-in page
        router.push("/signin");
      } else {
        toast.error(
          error?.response?.data?.message || "Failed to update profile."
        );
      }
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-[20px]">
          <div className="2xl:p-[50px] lg:p-[25px] p-[20px] rounded-[10px] shadow-lg bg-white w-full">
            <h3 className="2xl:text-[32px] lg:text-[26px] md:text-[20px] text-[16px] font-semibold 2xl:mb-[40px] lg:mb-[30px] mb-[20px] text-[#000]">
              Details
            </h3>
            <div className="grid md:grid-cols-3 sm:grid-cols-2 grid-cols-1 2xl:gap-x-[40px] lg:gap-x-[20px] gap-x-[15px]  2xl:gap-y-[40px] lg:gap-y-[20px] sm:gap-y-[15px] gap-y-[10px]">
              <div>
                <div>
                  <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                    Email Address
                    {errors.email && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.email.message as string}
                      </p>
                    )}
                  </label>
                  <input
                    type="text"
                    className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                    {...register("email")}
                    readOnly
                  />
                </div>
              </div>
              <div>
                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                  Date of birth
                  {errors.dob && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.dob.message as string}
                    </p>
                  )}
                </label>
                <input
                  type="date"
                  className="text-[#000] xl:text-[18px] lg:text-[16px] text-[14px] 2xl:p-[20px] lg:p-[15px] p-[15px] py-[10px] 2xl:h-[66px] lg:h-[55px] h-[48px] border border-[#B2B2B2] rounded-[10px] w-full focus:outline-none"
                  {...register("dob")}
                />
              </div>

              <div>
                <label className="2xl:text-[20px] lg:text-[18px] md:text-[16px] sm:text-[14px] text-[12px] leading-[100%] text-[#535353] sm:mb-[10px] mb-[6px] block">
                  Address Line 1
                  {errors.addressone && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.addressone.message as string}
                    </p>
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
                  City
                  {errors.city && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.city.message as string}
                    </p>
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
                    <p className="text-sm text-red-500 mt-1">
                      {errors.postalcode.message as string}
                    </p>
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
                  Address Line 2
                  {errors.addresstwo && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.addresstwo.message as string}
                    </p>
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
                  Country
                  {errors.country && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.country.message as string}
                    </p>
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
