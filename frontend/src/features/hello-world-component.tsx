"use client";

import { useSession, signOut } from "next-auth/react";
import toast from "react-hot-toast";

export function HelloWorldComponent() {
  const { data: session } = useSession();

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/signin" });
    toast.success("Signed out successfully!");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-6xl font-bold text-gray-900 mb-4">
            Hello World!
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Welcome, {session?.user?.name || session?.user?.email}!
          </p>
          <button
            onClick={handleSignOut}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
} 