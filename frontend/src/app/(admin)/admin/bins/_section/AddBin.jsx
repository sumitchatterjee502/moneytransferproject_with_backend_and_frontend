"use client";

import React, { useEffect, useState } from "react";
import creditCardType from "credit-card-type";
import {
  SiVisa,
  SiMastercard,
  SiAmericanexpress,
  SiDiscover,
} from "react-icons/si";

// RuPay SVG icon
const RuPayIcon = () => (
  <svg
    width="32"
    height="18"
    viewBox="0 0 200 80"
    xmlns="http://www.w3.org/2000/svg"
  >
    <text
      x="10"
      y="50"
      fontSize="40"
      fontWeight="700"
      fill="#004B8D"
      fontFamily="Arial, Helvetica, sans-serif"
      style={{ fontStyle: "italic" }}
    >
      Ru
    </text>
    <text
      x="75"
      y="50"
      fontSize="40"
      fontWeight="700"
      fill="#F47920"
      fontFamily="Arial, Helvetica, sans-serif"
      style={{ fontStyle: "italic" }}
    >
      Pay
    </text>
  </svg>
);
const MaestroIcon = () => (
  <div className="w-10 h-6 rounded-sm flex items-center justify-center relative overflow-hidden">
    <div className="absolute inset-y-0 left-0 w-1/2 bg-[#0064FF]" />
    <div className="absolute inset-y-0 right-0 w-1/2 bg-[#D9222A]" />
    <div className="relative text-[9px] font-semibold text-white tracking-tight">
      maestro
    </div>
  </div>
);


const detectRuPay = (bin) => {
  if (!bin || bin.length < 4) return false;
  const prefix4 = bin.slice(0, 4);
  const prefix6 = bin.slice(0, 6);

  return (
    prefix4 === "5085" ||
    prefix4 === "5086" ||
    prefix4 === "5087" ||
    prefix4 === "5088" ||
    prefix4 === "5089" ||
    prefix4 === "6069" ||
    prefix4 === "6521" ||
    (prefix6 >= "508500" && prefix6 <= "508999")
  );
};


const renderBrandIcon = (type, niceBrand) => {
  const key = (type || "").toLowerCase();

  if (key === "visa") return <SiVisa className="text-[#1a1f71] text-xl" />;
  if (key === "mastercard")
    return <SiMastercard className="text-[#EB001B] text-xl" />;
  if (key === "american-express")
    return <SiAmericanexpress className="text-[#2E77BC] text-xl" />;
  if (key === "discover")
    return <SiDiscover className="text-[#FF6000] text-xl" />;
  if (key === "rupay") return <RuPayIcon />;
  if (key === "maestro") return <MaestroIcon />;  // ✅ Maestro support

  if (niceBrand) {
    return (
      <span className="px-2 py-1 text-xs rounded-full bg-[#F4F1FA] text-[#5B2E91] font-medium">
        {niceBrand}
      </span>
    );
  }

  return <span className="text-gray-400 text-xs">---</span>;
};

// onSave will receive: { bin_number, bin_brand, status }
const AddBin = ({ onSave, onCancel, loading, error, initialValue, mode = "add" }) => {
  const [binNumber, setBinNumber] = useState(initialValue?.bin_number || "");
  const [status, setStatus] = useState(
    initialValue?.status != null ? String(initialValue.status) : "1"
  );
  const [brandType, setBrandType] = useState("");
  const [niceBrand, setNiceBrand] = useState("");
  const [localError, setLocalError] = useState(null);

  // When editing, pre-detect brand from existing number / brand
  useEffect(() => {
    if (!initialValue) return;

    if (initialValue.bin_number) {
      const num = String(initialValue.bin_number);
      setBinNumber(num);

      // Prefer detecting by number
      if (detectRuPay(num)) {
        setBrandType("rupay");
        setNiceBrand("RuPay");
      } else {
        const results = creditCardType(num);
        if (results && results.length > 0) {
          setBrandType(results[0].type);
          setNiceBrand(results[0].niceType);
        }
      }
    }

    if (initialValue.status != null) {
      setStatus(String(initialValue.status));
    }

    // Fallback: if API already returns a name like "Visa" / "RuPay"
    if (!niceBrand && initialValue.bin_brand) {
      const b = initialValue.bin_brand.toLowerCase();
      if (b.includes("visa")) {
        setBrandType("visa");
      } else if (b.includes("mastercard")) {
        setBrandType("mastercard");
      } else if (b.includes("american") || b.includes("amex")) {
        setBrandType("american-express");
      } else if (b.includes("discover")) {
        setBrandType("discover");
      } else if (b.includes("rupay")) {
        setBrandType("rupay");
      }
      setNiceBrand(initialValue.bin_brand);
    }
  }, [initialValue]);

  // Handle BIN input + detect brand on change
  const handleBinChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "");
    const trimmed = raw.slice(0, 16);
    setBinNumber(trimmed);

    if (trimmed.length >= 4) {
      // RuPay first
      if (detectRuPay(trimmed)) {
        setBrandType("rupay");
        setNiceBrand("RuPay");
        return;
      }

      const results = creditCardType(trimmed);
      if (results && results.length > 0) {
        setBrandType(results[0].type);
        setNiceBrand(results[0].niceType);
      } else {
        setBrandType("");
        setNiceBrand("");
      }
    } else {
      setBrandType("");
      setNiceBrand("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);

    if (!/^\d{16}$/.test(binNumber)) {
      setLocalError("BIN/Card number must be exactly 16 digits.");
      return;
    }

    if (!brandType) {
      setLocalError("Card brand could not be detected.");
      return;
    }

    await onSave({
      bin_number: binNumber,
      bin_brand: niceBrand,
      status: Number(status),
    });
  };

  const combinedError = localError || error || null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#5B2E91]">
          {mode === "edit" ? "Edit Approved BIN" : "Add Approved BIN"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* BIN Input + Icon */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Card / BIN Number
            </label>
            <div className="relative">
              <input
                type="tel"
                inputMode="numeric"
                value={binNumber}
                onChange={handleBinChange}
                className="w-full border rounded-lg px-3 py-2 pr-16 text-sm tracking-widest"
                placeholder="16-digit card number"
              />
              <div className="absolute inset-y-0 right-2 flex items-center">
                {renderBrandIcon(brandType, niceBrand)}
              </div>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Only digits allowed, exactly 16 digits.
            </p>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          {combinedError && (
            <p className="text-sm text-red-600">{combinedError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="px-4 py-2 rounded-lg border text-sm"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white text-sm hover:bg-[#4A2378] disabled:opacity-60"
            >
              {loading ? "Saving..." : mode === "edit" ? "Update BIN" : "Save BIN"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBin;
