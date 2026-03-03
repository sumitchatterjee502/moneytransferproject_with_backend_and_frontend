'use client';
import React, { useState } from "react";

type PurposePayload = {
  name: string;
  description: string;
  isActive: boolean;
};

export type SaveResult = {
  error: boolean;
  message?: string;
  responseData?: any;
  status?: boolean;
};

type Props = {
  // Parent should resolve with SaveResult (recommended).
  // If your parent currently returns void, change it to return SaveResult.
  onSave: (data: PurposePayload) => Promise<SaveResult>;
  onCancel: () => void;
};

const AddPurpose: React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState<PurposePayload>({
    name: "",
    description: "",
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null); // <-- popup state
  console.log("error1", errorMsg)

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "isActive" ? value === "true" : value,
    }));
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (submitting) return;

  setSubmitting(true);
  try {
    const res = await onSave(form);

    // Optional: if you want the parent to show a toast, you can return message via res
    // if (res?.error) {
    //   console.log("Add Purpose Error",res?.message);
      
    //   setErrorMsg(res?.message || "Bad Request (400).")
    // }
    if (res?.error) {
  setErrorMsg(res?.message || "Bad Request (400).");
  return;
}

    // success path (201) is handled by parent list refresh; we still close here
  } catch (err: any) {
    console.log("Add Purpose Error", err)

    const serverMsg =
    err?.response?.data?.message ||
    err?.data?.message ||
    err?.message ||
    (err instanceof Error ? err.message : String(err)) || // force string
    "Bad Request (400).";

  setErrorMsg(serverMsg);
   
    // const serverMsg = err
      // err?.data?.message ?? err?.response?.data?.message ?? err?.message;

    // if (err) {
    //   setErrorMsg(err || "Bad Request (400).");
    // }
    // ignore other statuses; we're closing anyway
  } finally {
    setSubmitting(false);
    // onCancel(); // 🔒 always close the modal, regardless of 201 or 400
  }
};



  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md relative">
        <h2 className="text-lg font-semibold mb-4">Add Purpose</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Purpose name"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Purpose description"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Status</label>
            <select
              name="isActive"
              value={form.isActive ? "true" : "false"}
              onChange={handleChange}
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

        {/* Error Popup */}
        {errorMsg && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm">
              <h3 className="text-base font-semibold mb-2"></h3>
              <p className="text-sm text-red-600">{String(errorMsg)}</p>
              <div className="flex justify-end mt-4">
                <button
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white"
                  onClick={() => setErrorMsg(null)}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddPurpose;
