"use client";

import React from "react";

type CustomAlertProps = {
  open: boolean;
  message: string;
  onClose: () => void;
};

export default function CustomAlert({ open, message, onClose }: CustomAlertProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-opacity-50 flex items-center justify-center z-[9999]">
      <div className="bg-white w-full max-w-sm rounded-lg p-6 shadow-xl text-center">
        <h2 className="text-xl font-semibold mb-3 text-[#6634B1]">Notice</h2>

        <p className="text-gray-700 mb-6">{message}</p>

        <button
          onClick={onClose}
          className="px-6 py-2 w-full rounded-md bg-[#6634B1] text-white font-medium hover:bg-[#5a2f9e]"
        >
          OK
        </button>
      </div>
    </div>
  );
}
