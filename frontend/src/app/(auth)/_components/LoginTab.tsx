import { Fragment } from "react"
import { useRouter, usePathname } from "next/navigation";
import { store } from "@/lib/store/store";
import { startLoading, stopLoading } from "@/lib/store/slices/ui-slice";

const LoginTab = () =>{
    const router = useRouter();
    const pathname = usePathname();
    const activeTab = pathname === "/signup" ? "register" : "login";

    const handleTabClick = (tab: "login" | "register") => {
        store.dispatch(startLoading());
        if (tab === "login" && pathname !== "/signin") {
            store.dispatch(stopLoading());
            router.push("/signin");
        } else if (tab === "register" && pathname !== "/signup") {
            store.dispatch(stopLoading());
            router.push("/signup");
        }
    };

    return(
        <Fragment>
            <h2 className="font-semibold text-center text-[#000] lg:text-[36px] md:text-[30px] sm:text-[26px] text-[22px]">
                Welcome to Senditoo
            </h2>
            {
                activeTab === "login" && (
                    <p className="font-semibold text-center text-[#535353] lg:mb-[40px] md:mb-[35px] sm:mb-[25px] mb-[20px] lg:text-[18px] sm:text-[16px] text-[15px]">
                        Please Login to Continue
                    </p>
                )
            }
            <div className="flex justify-center xl:gap-[60px]  xl:mb-[40px] lg:gap-[50px] md:gap-[40px] sm:gap-[30px] gap-[20px] mb-[30px]">
                <button 
                    type="button" 
                    className={`toggle-login-btn xl:text-[26px] lg:text-[20px] sm:text-[18px] text-[18px] ${
                        activeTab === "login"
                          ? "text-[#6634B1] font-bold border-b-2 border-[#6634B1]"
                          : "text-[#535353] font-medium"
                      } cursor-pointer`}
                    onClick={() => handleTabClick("login")}
                >
                    Login
                </button>
                <button
                    type="button"
                    className={`toggle-register-btn xl:text-[26px] lg:text-[20px] sm:text-[18px] text-[18px] ${
                    activeTab === "register"
                        ? "text-[#6634B1] font-bold border-b-2 border-[#6634B1]"
                        : "text-[#535353] font-medium"
                    } cursor-pointer`}
                    onClick={() => handleTabClick("register")}
                >
                    Register
                </button>
            </div>
        </Fragment>
    )
}

export default LoginTab