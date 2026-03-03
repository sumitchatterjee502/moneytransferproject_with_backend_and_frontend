'use client';
import React, { useState } from 'react';
import { CreateTransactionPayload } from '@/lib/api/admin/transactionFeesApi';

type Props = {
  onSave: (data: CreateTransactionPayload) => void;
  onCancel: () => void;
};

type FormState = {
  feeType: 'FLAT' | 'PERCENTAGE';
  transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
  feeValue: number | '';     // numeric in payload, but we keep a string mirror for input
  currency: string;
  minimumFee: number | '';
  maximumFee: number | '';
  description: string;
};

type Errors = Partial<Record<keyof FormState, string>> & { _form?: string };

const AddTransactionFee: React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState<FormState>({
    feeType: 'FLAT',
    transactionType: 'SEND_MONEY',
    feeValue: 0,
    currency: 'GBP',
    minimumFee: 0,
    maximumFee: 0,
    description: '',
  });

  // string mirror used only for input control (so we can enforce 2 decimals while typing)
  const [feeValueInput, setFeeValueInput] = useState<string>(
    typeof form.feeValue === 'number' ? String(form.feeValue) : ''
  );

  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const setField = (name: keyof FormState, value: string | number) => {
    setForm(prev => ({ ...prev, [name]: value } as FormState));
    setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;

    if (name === 'feeValue') {
      // allow only up to 2 decimal places while typing (optional empty)
      const re = /^\d{0,9}(\.\d{0,2})?$/;
      if (value === '' || re.test(value)) {
        setFeeValueInput(value);
        setErrors(prev => ({ ...prev, feeValue: undefined }));
      }
      return;
    }

    if (type === 'number') {
      const v = value === '' ? '' : Number(value);
      setField(name as keyof FormState, v);
    } else {
      setField(name as keyof FormState, value);
    }
  };

  const validate = (data: FormState): Errors => {
    const err: Errors = {};
    const allowedFeeTypes = ['FLAT', 'PERCENTAGE'] as const;
    const allowedTxnTypes = ['SEND_MONEY', 'AIRTIME', 'ELECTRICITY'] as const;

    if (!data.feeType || !allowedFeeTypes.includes(data.feeType)) {
      err.feeType = 'Select a valid fee type.';
    }

    if (!data.transactionType || !allowedTxnTypes.includes(data.transactionType)) {
      err.transactionType = 'Select a valid transaction type.';
    }

    if (!data.currency || !data.currency.trim()) {
      err.currency = 'Currency is required.';
    }

    // feeValue: must be > 0 (flat), and >0 & ≤100 (percentage); 2 decimals max
    const s = feeValueInput.trim();
    if (!s) {
      err.feeValue = 'Fee value is required.';
    } else if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      err.feeValue = 'Use up to 2 decimal places.';
    } else {
      const v = Number(s);
      if (data.feeType === 'FLAT') {
        if (v <= 0) err.feeValue = 'Flat fee must be greater than 0.';
      } else if (data.feeType === 'PERCENTAGE') {
        if (v <= 0 || v > 100) err.feeValue = 'Percentage must be > 0 and ≤ 100.';
      }
    }

    const minEmpty = data.minimumFee === '' || Number.isNaN(Number(data.minimumFee));
    const maxEmpty = data.maximumFee === '' || Number.isNaN(Number(data.maximumFee));

    if (minEmpty) err.minimumFee = 'Minimum fee is required.';
    if (maxEmpty) err.maximumFee = 'Maximum fee is required.';

    if (!minEmpty) {
      const min = Number(data.minimumFee);
      if (min <= 0) err.minimumFee = 'Minimum fee must be greater than 0.';
    }
    if (!maxEmpty) {
      const max = Number(data.maximumFee);
      if (max <= 0) err.maximumFee = 'Maximum fee must be greater than 0.';
    }
    if (!minEmpty && !maxEmpty) {
      const min = Number(data.minimumFee);
      const max = Number(data.maximumFee);
      if (max < min) err.maximumFee = 'Maximum fee must be ≥ minimum fee.';
    }

    if (!data.description || !data.description.trim()) {
      err.description = 'Description is required.';
    } else if (data.description.trim().length > 200) {
      err.description = 'Description must be 200 characters or less.';
    }

    return err;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    // keep form.feeValue numeric in payload; use feeValueInput for validation
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const payload: CreateTransactionPayload = {
        feeType: form.feeType,
        transactionType: form.transactionType,
        feeValue: Number(feeValueInput), // convert string → number here
        currency: form.currency,
        minimumFee: Number(form.minimumFee),
        maximumFee: Number(form.maximumFee),
        description: form.description.trim(),
      };
      await onSave(payload);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = (hasError?: boolean) =>
    `w-full border rounded-lg px-3 py-2 ${hasError ? 'border-red-500' : 'border-gray-300'}`;

  const hint = (msg?: string) =>
    msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Add Transaction Fee</h2>
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {/* Fee Type */}
          <div>
            <label className="block text-sm mb-1">Fee Type</label>
            <select
              name="feeType"
              value={form.feeType}
              onChange={handleChange}
              className={inputCls(!!errors.feeType)}
              aria-invalid={!!errors.feeType}
              required
            >
              <option value="FLAT">FLAT</option>
              <option value="PERCENTAGE">PERCENTAGE</option>
            </select>
            {hint(errors.feeType)}
          </div>

          {/* Transaction Type */}
          <div>
            <label className="block text-sm mb-1">Transaction Type</label>
            <select
              name="transactionType"
              value={form.transactionType}
              onChange={handleChange}
              className={inputCls(!!errors.transactionType)}
              aria-invalid={!!errors.transactionType}
              required
            >
              <option value="SEND_MONEY">SEND MONEY</option>
              <option value="AIRTIME">AIRTIME</option>
              <option value="ELECTRICITY">ELECTRICITY</option>
            </select>
            {hint(errors.transactionType)}
          </div>

          {/* Fee Value (restricted to 2 decimals) */}
          <div>
            <label className="block text-sm mb-1">
              Fee Value{form.feeType === 'PERCENTAGE' ? ' (%)' : ''}
            </label>
            <input
              name="feeValue"
              type="text"                          // text so we can control decimals
              value={feeValueInput}
              onChange={handleChange}
              className={inputCls(!!errors.feeValue)}
              placeholder={
                form.feeType === 'PERCENTAGE' ? 'e.g. 0.50 to 100' : 'greater than 0'
              }
              inputMode="decimal"
              aria-invalid={!!errors.feeValue}
              required
            />
            <div className="flex justify-between">
              {hint(errors.feeValue)}
              <span className="text-xs text-gray-400 ml-auto">Max 2 decimals</span>
            </div>
          </div>

          {/* Currency */}
          <div>
            <label className="block text-sm mb-1">Currency</label>
            <select
              name="currency"
              value={form.currency}
              onChange={handleChange}
              className={inputCls(!!errors.currency)}
              aria-invalid={!!errors.currency}
              required
            >
              <option value="GBP">GBP</option>
            </select>
            {hint(errors.currency)}
          </div>

          {/* Minimum Fee */}
          <div>
            <label className="block text-sm mb-1">Minimum Fee</label>
            <input
              name="minimumFee"
              type="number"
              value={form.minimumFee}
              onChange={handleChange}
              className={inputCls(!!errors.minimumFee)}
              placeholder="must be > 0"
              min={0.01}
              step="any"
              aria-invalid={!!errors.minimumFee}
              required
            />
            {hint(errors.minimumFee)}
          </div>

          {/* Maximum Fee */}
          <div>
            <label className="block text-sm mb-1">Maximum Fee</label>
            <input
              name="maximumFee"
              type="number"
              value={form.maximumFee}
              onChange={handleChange}
              className={inputCls(!!errors.maximumFee)}
              placeholder="must be > 0 and ≥ min"
              min={0.01}
              step="any"
              aria-invalid={!!errors.maximumFee}
              required
            />
            {hint(errors.maximumFee)}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm mb-1">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className={inputCls(!!errors.description)}
              placeholder="Description of the fee"
              rows={3}
              maxLength={200}
              aria-invalid={!!errors.description}
              required
            />
            <div className="flex justify-between">
              {hint(errors.description)}
              <span className="text-xs text-gray-400 ml-auto">
                {form.description.length}/200
              </span>
            </div>
          </div>

          {/* Submit and Cancel Buttons */}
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

export default AddTransactionFee;
