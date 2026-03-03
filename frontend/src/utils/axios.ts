// import axios from "axios";
// import { API_URL, API_PATH } from "./config";
// import { store } from "@/lib/store/store";
// import { startLoading, stopLoading } from "@/lib/store/slices/ui-slice";
// import { signOut } from "next-auth/react";
// import toast from "react-hot-toast";

// let isSessionExpiredHandled = false; //  Flag to prevent duplicate handling


// const axiosInstance = axios.create({
//   baseURL: API_URL + API_PATH || "http://localhost:3002",
//   timeout: 60000, // Increased timeout to 30 seconds for better reliability
//   headers: {
//     "Content-Type": "application/json",
//     Accept: "application/json",
//     //'X-Api-Key': process.env.APITOKEN
//   },
// });

// // Attach global loading interceptors
// axiosInstance.interceptors.request.use(
//   (config) => {
//     try {
//       store.dispatch(startLoading());
//     } catch (_) {}
//     return config;
//   },
//   (error) => {
//     try {
//       store.dispatch(stopLoading());
//     } catch (_) {}
//     return Promise.reject(error);
//   }
// );

// axiosInstance.interceptors.response.use(
//   (response) => {
//     try {
//       store.dispatch(stopLoading());
//     } catch (_) {}
//     return response;
//   },
//   (error) => {
//     try {
//       store.dispatch(stopLoading());
//       // Check for "jwt expired" error in the response data
//       if (
//         error?.response?.data?.message === "Session Expired" &&
//         error?.response?.data?.responseData?.[0]?.message === "jwt expired"
//       ) {
//        if (!isSessionExpiredHandled) {
//           isSessionExpiredHandled = true;
//           toast.error("Session expired! Please log in again.");
//           signOut({ callbackUrl: "/signin" });
//         }
//       }
//     } catch (_) {}
//     return Promise.reject(error);
//   }
// );

// export default axiosInstance;
// 



import axios from "axios";
import { API_URL, API_PATH, ADMIN_API_URL } from "./config";
import { store } from "@/lib/store/store";
import { startLoading, stopLoading } from "@/lib/store/slices/ui-slice";
import { signOut, getSession } from "next-auth/react";
import toast from "react-hot-toast";

let isSessionExpiredHandled = false;

// Helper function to get the correct login URL based on usertype
const getLoginUrl = async () => {
  try {
    const session = await getSession();
    const usertype = (session?.user as any)?.usertype;
    if (usertype === "ADMIN" || usertype === "OPERATOR") {
      return "/admin/login";
    }
    return "/signin";
  } catch {
    // Fallback: check localStorage for usertype
    if (typeof window !== "undefined") {
      const usertype = localStorage.getItem("__last_usertype__");
      if (usertype === "ADMIN" || usertype === "OPERATOR") {
        return "/admin/login";
      }
    }
    return "/signin";
  }
};

// Helper function to create axios instance with interceptors
const createAxiosInstance = (baseURL: string) => {
  const instance = axios.create({
    baseURL,
    timeout: 60000,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  // Request interceptor
  instance.interceptors.request.use(
    (config) => {
      try {
        store.dispatch(startLoading());
      } catch (_) {}
      return config;
    },
    (error) => {
      try {
        store.dispatch(stopLoading());
      } catch (_) {}
      return Promise.reject(error);
    }
  );

  // Response interceptor
  instance.interceptors.response.use(
    (response) => {
      try {
        store.dispatch(stopLoading());
      } catch (_) {}
      return response;
    },
    async (error) => {
      try {
        store.dispatch(stopLoading());
        if (
          error?.response?.data?.message === "Session Expired" &&
          error?.response?.data?.responseData?.[0]?.message === "jwt expired"
        ) {
          if (!isSessionExpiredHandled) {
            isSessionExpiredHandled = true;
            toast.error("Session expired! Please log in again.");
            const loginUrl = await getLoginUrl();
            signOut({ callbackUrl: loginUrl });
          }
        }
      } catch (_) {}
      return Promise.reject(error);
    }
  );

  return instance;
};

// Regular API instance
export const axiosInstance = createAxiosInstance(
  API_URL + API_PATH
);

// Admin API instance
export const adminAxiosInstance = createAxiosInstance(
  ADMIN_API_URL || "https://sendbe.dapl.live/api/"
);

export default axiosInstance;