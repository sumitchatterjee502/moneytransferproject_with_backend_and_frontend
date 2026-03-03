// components/SessionExpiryManager.tsx
"use client";

import { useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "react-hot-toast";

const LS_KEY = "fixedSessionExpiryISO";
const CHANNEL = "session-expiry";

export default function SessionExpiryManager() {
  const { data: session, status } = useSession();
  const warnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnedFor = useRef<string | null>(null);
  const bc = useRef<BroadcastChannel | null>(null);

  // clear timers helper
  const clearTimers = () => {
    if (warnTimer.current) clearTimeout(warnTimer.current);
    if (logoutTimer.current) clearTimeout(logoutTimer.current);
    warnTimer.current = null;
    logoutTimer.current = null;
  };

  // Helper function to get the correct login URL based on usertype
  const getLoginUrl = (usertype?: string) => {
    if (usertype === "ADMIN" || usertype === "OPERATOR") {
      return "/admin/login";
    }
    return "/signin";
  };

  // sync logout/warning across tabs
  useEffect(() => {
    if (typeof window === "undefined") return;

    // BroadcastChannel for modern browsers
    try {
      bc.current = new BroadcastChannel(CHANNEL);
      bc.current.onmessage = (e) => {
        if (e?.data === "logout-now") {
          // Get usertype from localStorage (session might not be available in cross-tab scenarios)
          const usertype = typeof window !== "undefined" ? localStorage.getItem("__last_usertype__") : null;
          const loginUrl = getLoginUrl(usertype as string);
          signOut({ callbackUrl: loginUrl });
        } else if (e?.data?.type === "warn" && typeof e.data.expires === "string") {
          if (warnedFor.current !== e.data.expires) {
            warnedFor.current = e.data.expires;
            toast("Session will expire within 5 minutes.", {
              id: "session-expiry-warning",
              duration: 60_000,
            });
          }
        }
      };
    } catch {
      // fallback to storage events only
    }

    // storage event fallback (other tabs)
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "__logout_now__" && ev.newValue === "1") {
        localStorage.removeItem("__logout_now__");
        // Get usertype from localStorage before logout
        const usertype = typeof window !== "undefined" ? localStorage.getItem("__last_usertype__") : null;
        const loginUrl = getLoginUrl(usertype as string);
        signOut({ callbackUrl: loginUrl });
      }
      if (ev.key === "__warn_now__" && ev.newValue) {
        const exp = ev.newValue;
        localStorage.removeItem("__warn_now__");
        if (warnedFor.current !== exp) {
          warnedFor.current = exp;
          toast("Session will expire within 5 minutes.", {
            id: "session-expiry-warning",
            duration: 60_000,
          });
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      bc.current?.close();
      clearTimers();
    };
  }, [session]);

  // main logic
  useEffect(() => {
    clearTimers();

    if (status !== "authenticated") {
      // user not logged — cleanup any saved expiry
      if (typeof window !== "undefined") {
        localStorage.removeItem(LS_KEY);
        localStorage.removeItem("__last_usertype__");
      }
      return;
    }

    // Store usertype in localStorage for cross-tab logout
    if (session?.user?.usertype && typeof window !== "undefined") {
      localStorage.setItem("__last_usertype__", session.user.usertype);
    }

    if (!session?.expires) return;

    // 1) capture fixed expiry once
    const existing = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    const fixedISO = existing || session.expires; // first time: use session.expires, then persist
    const fixedMs = Date.parse(fixedISO);

    if (!existing) {
      localStorage.setItem(LS_KEY, new Date(fixedMs).toISOString());
    }

    // 2) if already expired → sign out immediately
    const now = Date.now();
    if (!Number.isFinite(fixedMs) || fixedMs <= now) {
      triggerLogout();
      return;
    }

    // 3) schedule 5-minute warning
    const WARN_MS = 5 * 60 * 1000;
    const warnAt = fixedMs - WARN_MS;
    const warnDelay = warnAt - now;

    const emitWarn = () => {
      warnedFor.current = new Date(fixedMs).toISOString();
      // broadcast
      try {
        bc.current?.postMessage({ type: "warn", expires: warnedFor.current });
      } catch {}
      try {
        localStorage.setItem("__warn_now__", warnedFor.current);
      } catch {}
      toast("Session will expire within 5 minutes.", {
        id: "session-expiry-warning",
        duration: 60_000,
      });
    };

    if (warnDelay <= 0) {
      emitWarn();
    } else {
      warnTimer.current = setTimeout(emitWarn, warnDelay);
    }

    // 4) schedule hard logout at fixed time
    const logoutDelay = fixedMs - now;
    logoutTimer.current = setTimeout(() => {
      triggerLogout();
    }, logoutDelay);

    function triggerLogout() {
      // Get usertype from session or localStorage
      const usertype = session?.user?.usertype || (typeof window !== "undefined" ? localStorage.getItem("__last_usertype__") : null);
      const loginUrl = getLoginUrl(usertype as string);
      
      try {
        bc.current?.postMessage("logout-now");
      } catch {}
      try {
        localStorage.setItem("__logout_now__", "1");
      } catch {}
      // clear saved expiry to avoid reuse after sign-in
      try {
        localStorage.removeItem(LS_KEY);
        localStorage.removeItem("__last_usertype__");
      } catch {}
      signOut({ callbackUrl: loginUrl });
    }

    // 5) correct tiny drifts on visibility change
    const onVis = () => {
      const n = Date.now();
      const remain = fixedMs - n;
      if (remain <= 0) {
        triggerLogout();
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearTimers();
    };
  }, [status, session?.expires]);

  return null;
}
