'use client';
import React, { useState } from 'react';
import {CreateBusinessPayload} from '../../../../../lib/api/admin/businessPara'

type Props = {
    onSave: (data: CreateBusinessPayload) => void;
    onCancel: () => void;
};

const AddBusiness:React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState({
    parameter: 'exchange_rate_GBP_USD',
    value: '',
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e:React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e:React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSave(form); // send { parameter, value, description }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Add Business Setting</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">Parameter</label>
            <input
              name="parameter"
              // type='hidden'
              value={form.parameter}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="fx_margin 2"
              disabled
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Value</label>
            <input
              name="value"
              value={form.value}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="1.059"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Description</label>
            <input
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="hello"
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
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBusiness;

