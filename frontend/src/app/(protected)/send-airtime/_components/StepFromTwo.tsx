import React, { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "@/utils/axios";
import { useSession } from "next-auth/react";
import { setTransactionDetails } from "@/lib/store/slices/airtime-bill-slice";
interface StepFromTwoProps {
  currentStep: number;
  onNextStep: (payload: {
    confirmDetails: TransactionData;
    amounts: any; // you can type this properly if you want
  }) => void;
  prevStep: () => void;
}

type TransactionData = {
  mno: string;
  currency: string;
  mobileNumber: string;
  countryCode: string;
  voucher: string;
  amount?: string;
};

const StepFromTwo: React.FC<StepFromTwoProps> = ({
  currentStep,
  onNextStep,
  prevStep,
}) => {
  const dispatch = useDispatch();
  const transactionRef = useSelector(
    (state: any) => state.airtimeBill.transactionRef
  );

  const transactionDatafromCreate = useSelector(
    (state: any) => state.airtimeBill.createTransactioDetails
  );

  const [loading, setLoading] = useState(false);
  const { data: session, status } = useSession();
  const [formData, setFormData] = useState<TransactionData>({
    mno: "",
    currency: "",
    mobileNumber: "",
    countryCode: "+263",
    voucher: "25",
    amount: "",
  });

  // Fetch transaction details when transactionRef is available
  useEffect(() => {
    if (!transactionRef) return;
    (async () => {
      try {
        const token = session?.user?.token;
        const { data } = await axiosInstance.post(
          "/users/fetch-transactions",
          {
            transactionRef,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (!data?.error && data?.responseData?.length) {
          const tx = data.responseData[0];
          const payloadDetails = {
            mno: tx.mno || "",
            currency: tx.currency || "",
            mobileNumber: tx.mobile || "",
            countryCode: tx.countryCode || "+263",
            voucher: tx.amount || tx.voucher || "25",
            amount: tx.amount || tx.voucher || "25",
          };
          setFormData((prev) => ({
            ...prev,
            mno: tx.mno || "",
            currency: tx.currency || "",
            mobileNumber: tx.mobile || "",
            countryCode: tx.countryCode || "+263",
            voucher: tx.amount || tx.voucher || "25",
            amount: tx.amount || tx.voucher || "25",
          }));

          dispatch(setTransactionDetails(payloadDetails));
        }
      } catch {
        // Optionally handle error
        setLoading(false);
      }
    })();
  }, [transactionRef]);

  // Calculate values for display
  const valueDisplay = useMemo(() => {
    const amount =
      formData.amount && !isNaN(Number(formData.amount))
        ? Number(formData.amount)
        : 30;
    return {
      value: `${amount.toFixed(2)} ${formData.currency || "USD"}`,
      total: `${amount.toFixed(2)} ${formData.currency || "USD"}`,
    };
  }, [formData.amount, formData.currency]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
  
    // ⭐ NEW: build payload for next step
    const payload = {
      confirmDetails: formData,                // from fetch-transactions API
      amounts: transactionDatafromCreate || {}, // from step 1 create API
    };
  
    onNextStep(payload); // ⭐ pass to parent / stepper
  
    setLoading(false);
  };
  

  return (
    <>
      <form onSubmit={handleSubmit}>
        <div
          id="formStep2"
          className="step-form flex xl:flex-row flex-col xl:gap-0 gap-5  2xl:mb-[50px] lg:mb-[30px] mb-[70px] lg:mt-0 mt-[60px]"
          style={{ display: currentStep === 2 ? "flex" : "none" }}
        >
          <div className="lg:relative absolute top-[58px] left-0 right-0 py-[17px] bg-[#fff] lg:hidden block shadow-sm">
            <span
              onClick={prevStep}
              className="absolute p-[5px] left-[20px] top-1/2 translate-y-[-50%] leading-[100%] cursor-pointer"
            >
              <i className="fa-solid fa-chevron-left text-[#000000] text-[14px]"></i>
            </span>
            <h2 className="text-center text-[18px] text-[#000] font-semibold">
              Confirm Details
            </h2>
          </div>
          <div className="xl:w-1/2  lg:w-full w-full xl:border-r border-0 border-[#B2B2B2] 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px] lg:rounded-[0] rounded-[10px] bg-white">
            <h2 className="text-[30px] leading-[26px] text-[#000] font-semibold mb-[40px] lg:block hidden">
              Confirm Details
            </h2>
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Select MNO
              </label>
              <select
                className="w-full rounded-[10px] lg:p-[20px] md:p-[15px] p-[10px]  bg-[#E9E9E9] text-[#535353] lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] focus:outline-none disabled:bg-[#E9E9E9]"
                value={formData.mno}
                disabled
              >
                <option value={formData.mno}>{formData.mno}</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="block lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] font-medium text-[#000]">
                Mobile number
              </label>
              <div className="flex gap-2">
                <div className="flex items-center gap-[5px] lg:min-w-[115px] min-w-[100px] lg:p-[15px] md:p-[10px] p-[5px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px]">
                  <img src="images/ZW.png" alt="" />
                  <span className="lg:text-[18px] md:text-[16px] text-[15px] text-[#000]">
                    {formData.countryCode}
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="Enter your number here"
                  className="w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] rounded-[10px] focus:outline-none lg:h-[66px]  md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] disabled:bg-[#E9E9E9]"
                  value={formData.mobileNumber}
                  disabled
                />
              </div>
            </div>
          </div>
          <div className="xl:w-1/2 lg:w-full w-full 2xl:px-[50px] xl:px-[15px] lg:px-[0px] px-[10px] lg:py-0 py-[10px]  lg:rounded-[0] rounded-[10px] bg-white">
            <h2 className="2xl:text-[30px] lg:text-[22px] text-[18px] 2xl:leading-[26px] lg:leading-[24px] leading-[22px] text-[#000] font-semibold 2xl:mb-[50px] lg:mb-[30px] lg:block hidden">
                Payment Amounts
            </h2>
            <div className="flex flex-col md:gap-[20px] gap-[10px]">
              <div className="grid grid-cols-2 gap-[10px]">
                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                  Value
                </label>
                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                  {valueDisplay.value}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-[10px]">
                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                  Value in GBP
                </label>
                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                  {/* {transactionDatafromCreate?.totalValueInGBP.toFixed(2)} GBP */}
                  {typeof transactionDatafromCreate?.totalValueInGBP ===
                    "number" &&
                  !isNaN(transactionDatafromCreate?.totalValueInGBP)
                    ? `${transactionDatafromCreate?.totalValueInGBP.toFixed(
                        2
                      )} GBP`
                    : "-"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-[10px]">
                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                  Fee
                </label>
                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                  {/* {transactionDatafromCreate?.fee.toFixed(2)} GBP */}
                  {typeof transactionDatafromCreate?.fee === "number" &&
                  !isNaN(transactionDatafromCreate?.fee)
                    ? `${transactionDatafromCreate?.fee.toFixed(2)} GBP`
                    : "-"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-[10px] lg:pt-[50px] pt-[20px] border-t border-[#B2B2B2] lg:mt-[30px] mt-[15px]">
                <label className="lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px] text-[#535353]">
                  Total
                </label>
                <p className="text-right text-[#000] font-semibold lg:mb-[10px] sm:mb-[5px] mb-[5px] lg:text-[18px] md:text-[16px] text-[15px]">
                  {/* {transactionDatafromCreate?.totalPayableGBP.toFixed(2)} GBP */}
                  {typeof transactionDatafromCreate?.totalPayableGBP ===
                    "number" &&
                  !isNaN(transactionDatafromCreate?.totalPayableGBP)
                    ? `${transactionDatafromCreate?.totalPayableGBP.toFixed(
                        2
                      )} GBP`
                    : "-"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {currentStep === 2 && (
          <div className="2xl:px-[50px] lg:px-[15px] px-[20px] lg:py-0 py-[10px] lg:bg-transparent bg-white lg:relative fixed left-0 right-0 bottom-0 lg:shadow-none shadow-lg">
            <button
              type="submit"
              disabled={loading}
              className={`cursor-pointer w-full text-white lg:text-[18px] text-[16px] px-[15px] py-[10px] rounded-[10px] lg:h-[56px] h-[46px] flex items-center justify-center transition-all duration-300 ease-in-out
                ${
                  !loading
                    ? "bg-[#6634B1] hover:bg-[#EE34B1] cursor-pointer"
                    : "bg-gray-400 cursor-not-allowed"
                }`}
              id="nextBtn"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin h-5 w-5 mr-2 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    ></path>
                  </svg>
                  Verify...
                </span>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        )}
      </form>
    </>
  );
};

export default StepFromTwo;
