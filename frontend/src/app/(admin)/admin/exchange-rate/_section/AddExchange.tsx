'use client';
import React, { useState, useEffect } from 'react';
import { CreateExchangePayload } from '@/lib/api/admin/exchangeRateApi';

type Props = {
  onSave: (data: CreateExchangePayload) => void;
  onCancel: () => void;
};

const AddExchange: React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState<CreateExchangePayload>({
    sourceCurrency: '',
    targetCurrency: '',
    rate: 0,            // numeric as required by payload
    startDate: '',
    description: '',
  });

  // keep a separate string for the input to avoid type issues while typing
  const [rateInput, setRateInput] = useState<string>('');
  const [errors, setErrors] = useState<{ rate?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setForm(prev => ({ ...prev, startDate: today }));
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (name === 'rate') {
      // allow only up to 3 decimals while typing
      const regex = /^\d{0,9}(\.\d{0,3})?$/;
      if (value === '' || regex.test(value)) {
        setRateInput(value);        // don't touch form.rate here
        setErrors(prev => ({ ...prev, rate: undefined }));
      }
      return;
    }

    setForm(prev => ({ ...prev, [name]: value }));

    if (name === 'sourceCurrency') {
      if (value === 'GBP') {
        setForm(prev => ({ ...prev, targetCurrency: 'USD' }));
      } else if (value === 'USD') {
        setForm(prev => ({ ...prev, targetCurrency: 'ZWG' }));
      } else if (value === 'ZWG') {
        setForm(prev => ({ ...prev, targetCurrency: 'GBP' }));
      } else if (value === 'ZIG') {
        setForm(prev => ({ ...prev, targetCurrency: 'GBP' }));
      } else {
        setForm(prev => ({ ...prev, targetCurrency: '' }));
      }
    }
  };

  const validate = (): boolean => {
    const err: { rate?: string } = {};
    const s = rateInput.trim();

    if (!s) {
      err.rate = 'Exchange rate is required.';
    } else if (!/^\d+(\.\d{1,3})?$/.test(s)) {
      err.rate = 'Exchange rate can have up to 3 decimal places only.';
    } else if (Number(s) <= 0) {
      err.rate = 'Exchange rate must be greater than 0.';
    }

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload: CreateExchangePayload = {
        ...form,
        rate: Number(rateInput),   // convert to number only at submit
      };
      await onSave(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Add Exchange Rate</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Source Currency */}
          <div>
            <label className="block text-sm mb-1">Source Currency</label>
            <select
              name="sourceCurrency"
              value={form.sourceCurrency}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Select Source Currency</option>
              <option value="GBP">GBP</option>
              <option value="USD">USD</option>
              <option value="ZWG">ZWG</option>
              <option value="ZIG">ZIG</option>
            </select>
          </div>

          {/* Target Currency */}
          <div>
            <label className="block text-sm mb-1">Target Currency</label>
            <input
              name="targetCurrency"
              value={form.targetCurrency}
              readOnly
              className="w-full border rounded-lg px-3 py-2 bg-gray-100"
              disabled
            />
          </div>

          {/* Exchange Rate (string input) */}
          <div>
            <label className="block text-sm mb-1">Exchange Rate</label>
            <input
              name="rate"
              type="text"
              value={rateInput}
              onChange={handleChange}
              className={`w-full border rounded-lg px-3 py-2 ${
                errors.rate ? 'border-red-500' : ''
              }`}
              placeholder="e.g. 10.000"
              inputMode="decimal"
              maxLength={13} // safety cap: digits + dot
            />
            {errors.rate && (
              <p className="text-red-600 text-xs mt-1">{errors.rate}</p>
            )}
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm mb-1">Start Date</label>
            <input
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm mb-1">Description</label>
            <input
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Exchange rate between USD and GBP"
            />
          </div>

          {/* Buttons */}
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

export default AddExchange;
