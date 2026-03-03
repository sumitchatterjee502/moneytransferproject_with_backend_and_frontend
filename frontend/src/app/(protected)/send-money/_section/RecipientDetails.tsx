import React, { useState, useEffect, useMemo } from "react";
import {
  stepTwoFormSchema,
  stepTwoFormValues,
} from "../_schemas/stepTwoForm.schema";
import { useForm, SubmitHandler, Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useSession } from "next-auth/react";
import { saveRecipient, listOfRecipient, getCities, getPurposes } from "../../../../lib/api/sendMoney";
import { useAppDispatch } from "@/lib/store/hooks";
import { setTransactionId as setTransactionIdAction } from "@/lib/store/slices/send-money-slice";
import CryptoJS from "crypto-js"

interface StepTwoFromProps {
  currentStep: number;
  onNextStep: (data: stepTwoFormValues) => void;
  calculatedMoney: string;
  selectedFname: string;
  selectedLname: string;
  selectedCity: string;
  selectedMob: string;
  setFee: React.Dispatch<React.SetStateAction<string>>;
  setTotal: React.Dispatch<React.SetStateAction<string>>;
  setTransactionId: React.Dispatch<React.SetStateAction<string>>;
  youSend: string;
  theyReceive: string;
  sendCurrency: string;
  receiveCurrency: string;
}

type RecentPaidItem = {
  firstName: string;
  lastName: string;
  city: string;
  mobile: string;
  image?: string;
};

type City = { id: number; name: string; countryCode: string };
type Purpose = { id: number; name: string; description: string; isActive: boolean };
const RecipientDetails: React.FC<StepTwoFromProps> = ({
  currentStep,
  onNextStep,
  calculatedMoney,
  setTransactionId,
  setFee,
  setTotal,
  selectedFname,
  selectedLname,
  selectedCity,
  selectedMob,
  youSend, theyReceive, sendCurrency, receiveCurrency,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    trigger,
  } = useForm<stepTwoFormValues>({
    mode: "onChange",
    resolver: yupResolver(stepTwoFormSchema) as Resolver<stepTwoFormValues>,
    defaultValues: {
      firstName: selectedFname,
      lastName: selectedLname,
      city: selectedCity,
      mobile: selectedMob,
      purpose: "",
      amount: theyReceive,   
    },
  });
  useEffect(() => {
    console.log("Step2 amounts →", {
      youSend, theyReceive, sendCurrency, receiveCurrency, 
    });
  }, [youSend, theyReceive, sendCurrency, receiveCurrency]);
  
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [loadingPurposes, setLoadingPurposes] = useState(false);

  const dispatch = useAppDispatch();
  const [recentPaid, setRecentPaid] = useState<RecentPaidItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [responseData, setRespponseData] = useState<any[]>([]);
  const { data: session } = useSession();

  // --- Cities state ---
  const [cities, setCities] = useState<City[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const watchedFirstName = watch("firstName");
  const watchLastName = watch("lastName");
  const watchedCity = watch("city");
  const watchedMobile = watch("mobile");
  const watchedPurpose = watch("purpose");
  const onSubmit: SubmitHandler<stepTwoFormValues> = async (data) => {
    const isValid = await trigger("city");
    if (!isValid) return;
  
    const payload = {
      firstName: watchedFirstName || data.firstName,
      lastName: watchLastName,
      mobile: watchedMobile,
      city: watchedCity,
      purposeOfTransfer: watchedPurpose || data.purpose,
      sendAmount: youSend,
      userId: session?.user?.userId,
    };
  
    try {
      const AES_KEY = process.env.NEXT_PUBLIC_AES_KEY;
      const encryptedPayload = CryptoJS.AES.encrypt(JSON.stringify(payload), AES_KEY as string).toString() as string;
      const res = await saveRecipient(encryptedPayload, session?.user?.token as string);
  
      const apiData = res.responseData;
      setRespponseData(apiData);
  
      const tx = apiData?.[1];
      if (tx) {
        setFee(tx.fee);
        setTotal(tx.totalPayable);
        setTransactionId(tx.txnId);
        if (tx.txnId) dispatch(setTransactionIdAction(tx.txnId));
      }
  
      // ✅ ALWAYS go to step 3 after success
      onNextStep({
        ...data,
        amount: theyReceive,    // overwrite with latest
      });
    } catch (err) {
      console.log(err);
    }
  };
  
 
 console.log("calculatedMoney", calculatedMoney);
 

  const handleSenderDetails = (
    index: number,
    firstName: string,
    lastName: string,
    mobile: string,
    city: string
  ) => {
    setActiveIndex((prev) => (prev === index ? null : index));
    setValue("firstName", firstName);
    setValue("lastName", lastName);
    setValue("city", city);
    setValue("mobile", mobile);
  };

  useEffect(() => {
    setValue("firstName", selectedFname);
    setValue("lastName", selectedLname);
    setValue("city", selectedCity);
    setValue("mobile", selectedMob);
  }, [selectedFname, selectedLname, selectedCity, selectedMob, setValue]);

  const recipients = async () => {
    const payload = { userId: session?.user?.userId };
    try {
      const res = await listOfRecipient(session?.user?.token as string, payload);
      setRecentPaid(res.responseData);
    } catch (err) {
      console.log(err);
    }
  };

  // --- Fetch cities once token is ready ---
  useEffect(() => {
    if (!session?.user?.token) return;
    (async () => {
      try {
        setLoadingCities(true);
        const res = await getCities(session.user.token);
        setCities(res?.responseData ?? []);
      } catch (e) {
        console.error("Cities fetch failed", e);
      } finally {
        setLoadingCities(false);
      }
    })();
  }, [session?.user?.token]);
  useEffect(() => {
    if (!session?.user?.token) return;
    (async () => {
      try {
        setLoadingPurposes(true);
        const res = await getPurposes(session.user.token);
        // keep only active purposes (if needed)
        setPurposes((res?.responseData ?? []).filter((p: Purpose) => p.isActive));
      } catch (e) {
        console.error("Purposes fetch failed", e);
      } finally {
        setLoadingPurposes(false);
      }
    })();
  }, [session?.user?.token]);

  // De-duplicate by name+countryCode
  const uniqueCities = useMemo(() => {
    const seen = new Set<string>();
    return cities.filter((c) => {
      const key = `${c.name}|${c.countryCode}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [cities]);

  useEffect(() => {
    if (session?.user?.token) {
      recipients();
    }
  }, [session]);
  const cityOptions = useMemo(() => {
    // Ensure the currently selected city appears as an option
    const exists =
      watchedCity &&
      uniqueCities.some((c) => c.name.toLowerCase() === watchedCity.toLowerCase());

    const currentOpt = watchedCity
      ? [{ id: -1, name: watchedCity, countryCode: "" }]
      : [];

    return exists ? uniqueCities : [...currentOpt, ...uniqueCities];
  }, [uniqueCities, watchedCity]);
  return (
    <form id="moneyStep2" onSubmit={handleSubmit(onSubmit)}>
      <div
        style={{ display: currentStep === 2 ? "flex" : "none" }}
        className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5  lg:mb-[0px] mb-[70px] lg:mt-0 mt-[60px]"
      >
        <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
          <span className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer">
            <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
          </span>
          <h2 className="text-center text-[18px] text-[#000] font-semibold">
            Recipient Details
          </h2>
        </div>

        <div className="xl:w-1/2  lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
          <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] md:mb-[20px] mb-[15px]">
            Recipient Details
          </h2>

          {/* Amount */}
          <div className="mb-3">
            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
              Amount
            </label>
            <div className="flex items-center gap-[10px] mb-2">
              <div className="relative w-[100px]">
                <select className="appearance-none w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] bg-[#E9E9E9] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]  cursor-pointer">
                  <option value="USD">USD</option>
                </select>
                <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </div>
              </div>
              <input
                type="number"
                placeholder="Enter your number here"
                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                disabled
                value={theyReceive}
              />
            </div>
          </div>

          {/* Names */}
          <div className="mb-3">
            <div className="flex md:flex-row flex-col gap-3">
              <div className="md:w-1/2 w-full">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Recipient's First Name
                </label>
                <input
                  {...register("firstName")}
                  type="text"
                  placeholder="Enter recipient's first name here"
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                />
                {errors.firstName && (
                  <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                )}
              </div>

              <div className="md:w-1/2 w-full">
                <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                  Recipient's Last Name
                </label>
                <input
                  {...register("lastName")}
                  type="text"
                  placeholder="Enter recipient's last name here"
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
                />
                {errors.lastName && (
                  <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Mobile */}
          <div className="mb-3">
            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
              Recipient's Mobile number
            </label>
            <div className="flex items-center gap-[10px] mb-2">
              <div className="flex items-center gap-[5px] lg:min-w-[115px] min-w-[100px] lg:p-[15px] md:p-[10px] p-[5px] border border-[#B2B2B2] rounded-[10px] lg:h-[66px] md:h-[58px] sm:h-[50px]">
                  <img src="/images/ZW.png" alt="ZW" className="w-6 h-4 object-cover rounded-[2px]" />
                  <span className="lg:text-[18px] md:text-[16px] text-[15px] text-[#000]">+263</span>
                </div>
              <input
                type="text"
                placeholder="Enter recipient's mobile number here"
                {...register("mobile")}
                className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
              />
              
            </div>
            {errors.mobile && (
                  <p className="text-red-500 text-sm mt-1">{errors.mobile.message}</p>
                )}
          </div>

          {/* City (with datalist from API) */}
          {/* City (select that can show a city picked from Recently Paid) */}
          <div className="mb-5">
            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
              Recipient's City Name
            </label>

            <select
              {...register("city", { required: true })}
              // make it controlled so setValue reflects in UI
              value={watchedCity || ""}
              onChange={(e) =>
                setValue("city", e.target.value, { shouldDirty: true, shouldValidate: true })
              }
              className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
              disabled={loadingCities}
            >
              <option value="" disabled>
                {loadingCities ? "Loading cities..." : "Select a city"}
              </option>

              {cityOptions.map((c) => (
                <option key={`${c.id}-${c.name}`} value={c.name}>
                  {c.name} {c.countryCode ? `(${c.countryCode})` : ""}
                </option>
              ))}
            </select>

            {errors.city && (
              <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>
            )}
          </div>


          {/* Purpose */}
          <div className="mb-5">
            <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
              Recipient's Purpose of transfer
            </label>

            <select
              {...register("purpose", { required: true })}          // ✅ use "purpose"
              value={watchedPurpose || ""}                          // ✅ string | ""
              onChange={(e) => setValue("purpose", e.target.value, {
                shouldDirty: true,
                shouldValidate: true,
              })}
              className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]"
              disabled={loadingPurposes}
            >
              <option value="" disabled>
                {loadingPurposes ? "Loading purposes..." : "Select a purpose"}
              </option>
              {purposes.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>

            {errors.purpose && (                                   // ✅ errors.purpose
              <p className="text-red-500 text-sm mt-1">Please select a purpose.</p>
            )}
          </div>



          <div className="lg:px-[0px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
            <button
              type="submit"
              className="w-full bg-[#6634B1] text-white lg:text-[18px] text-[16px]  px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center hover:bg-[#EE34B1] transition-all duration-300 ease-in-out"
            >
              Continue
            </button>
          </div>
        </div>

        {/* Recently Paid */}
        <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[40px] lg:px-[15px] px-[10px] lg:py-0 py-[10px]  lg:rounded-[0] rounded-[10px] bg-white ">
          <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px]  md:mb-[20px] mb-[15px]">
            Recently Paid
          </h2>
          <div className="w-full flex flex-col gap-[20px]">
            {recentPaid.length > 0 ? (
              <>
              <p className="text-center text-[#535353] text-[16px] font-medium">No recently paid recipients found</p>
              </>
            ) :(
              <>
              {recentPaid.map((item, index) => {
                return (
                  <div
                    key={index}
                    className={`flex items-center gap-2 ${activeIndex === index ? "rece-paid active" : "rece-paid"
                      }`}
                    onClick={() =>
                      handleSenderDetails(
                        index,
                        item.firstName,
                        item.lastName,
                        item.mobile,
                        item.city
                      )
                    }
                  >
                    <div className="flex gap-[20px] items-center w-full">
                      <figure className="lg:w-[62px] w-[50px] lg:h-[62px] h-[50px] rounded-full overflow-hidden">
                        <img
                          src={item.image ? item.image : "/assets/profile.png"}
                          alt=""
                        />
                      </figure>
                      <div>
                        <h5 className="2xl:text-[24px] lg:text-[20px] text-[18px] font-semibold text-[#000]">
                          {item.firstName + " " + item.lastName}
                        </h5>
                        <p className="flex sm:flex-row flex-col sm:items-center items-start sm:gap-[20px] gap[5px] text-[#535353] 2xl:text-[18px] text-[14px]">
                          {item.city}
                          <span>{item.mobile}</span>
                        </p>
                      </div>
                    </div>
  
                    <div className="cursor-pointer sm:min-w-[46px] min-w-[35px] sm:w-[46px] w-[35px] items-center flex justify-center sm:text-[24px] text-[18px] text-[#535353] hover:text-[#EE34B1]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSenderDetails(
                            index,
                            item.firstName,
                            item.lastName,
                            item.mobile,
                            item.city
                          );
                        }}
                      >
                        Pay
                      </button>
                    </div>
                  </div>
                );
              })}
              </>
            )}
            
          </div>
        </div>
      </div>
    </form>
  );
};

export default RecipientDetails;
