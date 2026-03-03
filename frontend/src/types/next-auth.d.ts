import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      userId: string;
      token: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      mobile?: string | null;
      countryCode?: string | null;
      usertype?: string; 
      profile_complete_status?: number | null;
    };
  }

  interface User {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    mobile?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    token?: string;
    userId?: string;
    mobile?: string | null;
    name?: string | null;
    countryCode?: string | null;
    filePath?: string | null;
    emailId?: string | null;
    usertype?: string;          // ✅ important
    // keep your existing 'id' if you need it:
    id?: string;
  }
} 