"use client";

import React from "react";
import { useAppSelector } from "@/lib/store/hooks";

export default function LoadingOverlay() {
  const pending = useAppSelector((s) => s.ui.pendingRequests);

  if (!pending || pending <= 0) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-white">
        <div className="h-10 w-10 rounded-full border-4 border-white/30 border-t-white animate-spin" />
        <span className="text-sm">Loading...</span>
      </div>
    </div>
  );
}