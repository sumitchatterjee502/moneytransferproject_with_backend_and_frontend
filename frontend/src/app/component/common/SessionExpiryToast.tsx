// components/SessionExpiryToast.tsx
"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { toast } from "react-hot-toast";

export default function SessionExpiryToast() {
  const { data: session, status } = useSession();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnedFor = useRef<string | null>(null); // avoid duplicate toasts

  useEffect(() => {
    // clear any old timer when session/expires changes or on unmount
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (status !== "authenticated" || !session?.expires) return;

    const expMs = new Date(session.expires).getTime();
    if (!Number.isFinite(expMs)) return;

    const WARN_BEFORE_MS = 5 * 60 * 1000; // 5 minutes
    const warnAt = expMs - WARN_BEFORE_MS;
    const delay = warnAt - Date.now();

    const showWarning = () => {
      // prevent re-warning for the same expiry value
      if (warnedFor.current === session.expires) return;
      warnedFor.current = session.expires;

      toast("Session will expire within 5 minutes.", {
        id: "session-expiry-warning",
        duration: 60_000, // keep it around for a minute
      });
    };

    if (delay <= 0) {
      // already within 5 minutes → warn immediately
      showWarning();
    } else {
      timerRef.current = setTimeout(showWarning, delay);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [session?.expires, status]);

  return null;
}
