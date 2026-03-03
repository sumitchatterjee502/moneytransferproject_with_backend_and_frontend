'use client';
import React, { useState, useEffect } from "react";

type Props = {
  onApply: (sourceCurrency: string, targetCurrency: string) => void;
  onCancel: () => void;
};

const FilterForm: React.FC<Props> = ({ onApply, onCancel }) => {
  const [sourceCurrency, setSourceCurrency] = useState<string>("");
  const [targetCurrency, setTargetCurrency] = useState<string>("");

  // Automatically set targetCurrency based on sourceCurrency selection
  useEffect(() => {
    if (sourceCurrency === "GBP") {
      setTargetCurrency("USD"); // Set Target Currency to USD if Source is GBP
    } else if (sourceCurrency === "USD") {
      setTargetCurrency("ZWG"); // Set Target Currency to ZWG if Source is USD
    }
  }, [sourceCurrency]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply(sourceCurrency, targetCurrency); // Apply filter with selected currencies
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Apply Filter</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">Source Currency</label>
            <select
              value={sourceCurrency}
              onChange={(e) => setSourceCurrency(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Select Source Currency</option>
              <option value="GBP">GBP</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Target Currency</label>
            <input
              name="targetCurrency"
              value={targetCurrency}
              readOnly
              className="w-full border rounded-lg px-3 py-2"
              disabled
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 text-white"
            >
              Apply Filter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FilterForm;
