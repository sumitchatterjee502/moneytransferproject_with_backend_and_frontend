import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import axiosInstance from "@/utils/axios";
import axios from "axios";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email :{ label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        usertype: { label: "User Type", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }
        try {
          const res = await axiosInstance.post("/auth/login", {
            emailId: credentials.email,
            password: credentials.password,
            usertype: credentials.usertype,
          });

          if (res.status !== 200) {
            throw new Error("Authentication failed. Please try again.");
          }
          const user = res.data;

          // Handle account locked error
          if (user?.error === true && user?.message?.toLowerCase().includes("locked")) {
            throw new Error(user.message || "Your account has been locked. Please contact customer care");
          }

          // Handle API error responses
          if (user?.error === true && user?.message) {
            throw new Error(user.message);
          }

          if (
            user?.error === false &&
            Array.isArray(user.responseData) &&
            user.responseData.length > 0
          ) {
            if (user.responseData[0].usertype == "USER") {
              return user.responseData[0];
            } else {
              throw new Error("Invalid email or password. Please check your credentials and try again");
            }
          }
          
          // If we reach here, the response structure is unexpected
          throw new Error("Invalid credentials. Please check your email and password.");
        } catch (error: any) {
          // If error already has a message, use it
          if (error?.message && !error?.response) {
            throw error;
          }
          
          // Extract API error message
          const apiMsg = error?.response?.data?.message || error?.response?.data?.error;
          if (apiMsg) {
            console.error("Authorize error:", apiMsg);
            throw new Error(apiMsg);
          }
          
          // Handle network errors
          if (error?.code === "ECONNREFUSED" || error?.code === "ERR_NETWORK") {
            throw new Error("Unable to connect to the server. Please check your internet connection.");
          }
          
          console.error("Authorize error:", error);
          throw new Error("Invalid credentials. Please check your email and password.");
        }
      },
    }),
    CredentialsProvider({
      id: "adminCredentials",
      name: "Admin Login",
      credentials: {
        emailId: { label: "Username", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log("Admin authorize called with:", credentials);

        if (!credentials?.emailId || !credentials?.password) return null;

        try {
          const res = await axios.post(
            `${process.env.ADMIN_API_URL}admin/login`, 
            {
              emailId: credentials?.emailId,
              password: credentials?.password,
            }
          );

          console.log("Admin API response:", res);

          if (res.status !== 200) return null;

          const user = res.data;
          if (
            user?.error === false &&
            Array.isArray(user.responseData) &&
            user.responseData.length > 0
          ) {
            if(user.responseData[0].usertype == "ADMIN" || user.responseData[0].usertype == "OPERATOR"){

              return user.responseData[0];
            }else{
              return null
            }
          }

          return null;
        } catch (err: any) {
          
          console.error(
            "Admin authorize error:",
            err.response?.data || err.message
          );
          throw new Error(err.response?.data.message)
          // return null;
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 60 * 30, // 30 minutes
    updateAge: 0, // update session age every 1 minute
  },
  pages: {
    signIn: "/signin",
    signOut: "/signin",
    error: "/signin", // redirect to signin on error (e.g. session expired)
  },
  callbacks: {
    async jwt({ token, user, trigger, session}) {
      // If session is invalidated (e.g. maxAge exceeded), NextAuth will not call this with user
      console.log("callback",user);

      if (trigger === "update" && session) {
        if (session.hasOwnProperty("profile_complete_status")) {
          token.profile_complete_status = session.profile_complete_status;
        }
      }

      
      if (user) {
        token.token = (user as any)?.token;
        token.userId = (user as any)?.userId;
        token.mobile = (user as any)?.mobile;
        token.name = (user as any)?.name;
        token.countryCode = (user as any)?.countryCode;
        token.filePath = (user as any)?.filePath;
        token.emailId = (user as any)?.emailId;
        token.usertype = (user as any)?.usertype
        token.profile_complete_status = (user as any)?.profile_complete_status
       
      }
      return token;
    },
    async session({ session, token }) {
      // If session is expired, NextAuth will return null session automatically
      if (token && session.user) {
        (session.user as any).token = token.token;
        (session.user as any).userId = token.userId;
        (session.user as any).mobile = token.mobile;
        (session.user as any).name = token.name;
        (session.user as any).countryCode = token.countryCode;
        (session.user as any).image = token.filePath;
        (session.user as any).emailId = token.emailId;
        (session.user as any).usertype = token.usertype;
        (session.user as any).profile_complete_status = token.profile_complete_status
      
      }
      return session;
    },
  },
   
  events: {
    // Optionally, you can add a signOut event here if you want to do something on sign out
  },
};
