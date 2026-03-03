"use client";
import React, { useState } from "react";

type CityPayload = {
  name: string;
  countryCode: string;
  isActive: boolean;
};

type Props = {
  onSave: (data: CityPayload) => Promise<void>; // parent handles API
  onCancel: () => void;
};

const AddCity: React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState<CityPayload>({
    name: "",
    countryCode: "IN",
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      await onSave(form); // 🔹 parent handles API + fetchCities
    } catch (err) {
      console.error("Error adding city:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Add City</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">City Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Enter city name"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Country Code</label>
            <input
              name="countryCode"
              value={form.countryCode}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="IN"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Status</label>
            <select
              name="isActive"
              value={form.isActive ? "true" : "false"}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  isActive: e.target.value === "true",
                }))
              }
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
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
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCity;
