"use client";

import { useEffect, useRef, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

const INACTIVITY_TIMEOUT =  15 * 60 * 1000; // 15 minutes in milliseconds
const CHANNEL = "inactivity-timeout";

export default function InactivityTimeout() {
  const { data: session, status } = useSession();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const bc = useRef<BroadcastChannel | null>(null);
  const pathname = usePathname();

  // Helper function to get the correct login URL based on usertype
  const getLoginUrl = (usertype?: string) => {
    if (usertype === "ADMIN" || usertype === "OPERATOR") {
      return "/admin/login";
    }
    return "/signin";
  };

  // Handle logout
  const handleLogout = useCallback(() => {
    const usertype = session?.user?.usertype || 
      (typeof window !== "undefined" ? localStorage.getItem("__last_usertype__") : null);
    const loginUrl = getLoginUrl(usertype as string);

    // Broadcast logout to other tabs
    try {
      bc.current?.postMessage("inactivity-logout");
    } catch {}

    // Use localStorage as fallback for cross-tab sync
    try {
      localStorage.setItem("__inactivity_logout__", "1");
    } catch {}

    signOut({ callbackUrl: loginUrl });
  }, [session?.user?.usertype]);

  // Reset the inactivity timer
  const resetTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (status === "authenticated") {
      lastActivityRef.current = Date.now();
      timeoutRef.current = setTimeout(() => {
        handleLogout();
      }, INACTIVITY_TIMEOUT);
    }
  }, [status, handleLogout]);

  // Set up activity event listeners
  useEffect(() => {
    if (status !== "authenticated") {
      // Clear timer if not authenticated
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    // Don't track inactivity on login/signin pages
    if (pathname?.includes("/signin") || pathname?.includes("/login")) {
      return;
    }

    // List of events that indicate user activity
    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
      "keydown",
    ];

    // Add event listeners
    const handleActivity = () => {
      resetTimer();
    };

    events.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Initialize timer
    resetTimer();

    // Cleanup
    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [status, pathname, resetTimer]);

  // Set up BroadcastChannel for cross-tab synchronization
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      bc.current = new BroadcastChannel(CHANNEL);
      bc.current.onmessage = (e) => {
        if (e?.data === "inactivity-logout") {
          const usertype = typeof window !== "undefined" 
            ? localStorage.getItem("__last_usertype__") 
            : null;
          const loginUrl = getLoginUrl(usertype as string);
          signOut({ callbackUrl: loginUrl });
        }
      };
    } catch {
      // Fallback to storage events if BroadcastChannel is not supported
    }

    // Storage event fallback for cross-tab sync
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "__inactivity_logout__" && ev.newValue === "1") {
        localStorage.removeItem("__inactivity_logout__");
        const usertype = typeof window !== "undefined" 
          ? localStorage.getItem("__last_usertype__") 
          : null;
        const loginUrl = getLoginUrl(usertype as string);
        signOut({ callbackUrl: loginUrl });
      }
    };

    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
      bc.current?.close();
    };
  }, []);

  // Store usertype in localStorage for cross-tab logout
  useEffect(() => {
    if (session?.user?.usertype && typeof window !== "undefined") {
      localStorage.setItem("__last_usertype__", session.user.usertype);
    }
  }, [session?.user?.usertype]);

  return null;
}

