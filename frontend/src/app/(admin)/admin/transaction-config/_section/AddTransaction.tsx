'use client';

import React, { useState } from 'react';
import {
  type AddTransactionConfigPayload,
  type TransactionTypeApi,
} from '@/lib/api/admin/transactionConfig';

type Props = {
  onSave: (data: AddTransactionConfigPayload) => void | Promise<void>;
  onCancel: () => void;
};

type FormState = {
  transactionType: TransactionTypeApi | '';
  transactionFee: string;              // 2dp
  currency: string;
  minimumValue: string;                // 3dp
  maximumValue: string;                // 3dp
  minimumDenomination: string;         // 4dp
  transactionReferencePrefix: string;
  status: 'true' | 'false';
};

type Errors = Partial<Record<keyof FormState, string>>;

const AddTransaction: React.FC<Props> = ({ onSave, onCancel }) => {
  const [form, setForm] = useState<FormState>({
    transactionType: 'SEND_MONEY',
    transactionFee: '',
    currency: 'GBP',
    minimumValue: '',
    maximumValue: '',
    minimumDenomination: '',
    transactionReferencePrefix: 'TXN',
    status: 'true',
  });

  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const setField = (name: keyof FormState, value: string) => {
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const inputCls = (err?: string) =>
    `w-full border rounded-lg px-3 py-2 ${err ? 'border-red-500' : 'border-gray-300'}`;

  const validate = (f: FormState): Errors => {
    const e: Errors = {};
    if (!f.transactionType) e.transactionType = 'Select a type.';
    if (!f.currency?.trim()) e.currency = 'Currency is required.';

    // fee: 2 decimals
    if (!/^\d+(\.\d{1,2})?$/.test(f.transactionFee)) e.transactionFee = 'Enter a number (max 2 decimals).';

    // ✅ min/max: up to 3 decimals
    if (!/^\d+(\.\d{1,3})?$/.test(f.minimumValue)) e.minimumValue = 'Enter a number (max 3 decimals).';
    if (!/^\d+(\.\d{1,3})?$/.test(f.maximumValue)) e.maximumValue = 'Enter a number (max 3 decimals).';

    // denomination: up to 4 decimals
    if (!/^\d+(\.\d{1,4})?$/.test(f.minimumDenomination)) e.minimumDenomination = 'Enter a number (up to 4 decimals).';

    if (!f.transactionReferencePrefix?.trim()) e.transactionReferencePrefix = 'Required.';

    // logical checks
    const min = Number(f.minimumValue || 0);
    const max = Number(f.maximumValue || 0);
    if (!e.minimumValue && min <= 0) e.minimumValue = 'Must be > 0.';
    if (!e.maximumValue && max <= 0) e.maximumValue = 'Must be > 0.';
    if (!e.minimumValue && !e.maximumValue && max < min) e.maximumValue = 'Must be ≥ Min Value.';

    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting) return;

    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    const payload: AddTransactionConfigPayload = {
      transactionType: form.transactionType as TransactionTypeApi,
      transactionFee: Number(form.transactionFee),
      currency: form.currency.trim().toUpperCase(),
      minimumValue: Number(form.minimumValue),
      maximumValue: Number(form.maximumValue),
      minimumDenomination: Number(form.minimumDenomination),
      transactionReferencePrefix: form.transactionReferencePrefix.trim(),
      status: form.status === 'true',
    };

    setSubmitting(true);
    try {
      await onSave(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-lg">
        <h2 className="text-lg font-semibold mb-4">Add Transaction Config</h2>
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {/* Transaction Type */}
          <div>
            <label className="block text-sm mb-1">Transaction Type</label>
            <select
              className={inputCls(errors.transactionType)}
              value={form.transactionType}
              onChange={(e) => setField('transactionType', e.target.value)}
            >
              <option value="SEND_MONEY">SEND_MONEY</option>
              <option value="AIRTIME">AIRTIME</option>
              <option value="ELECTRICITY">ELECTRICITY</option>
            </select>
            {errors.transactionType && <p className="mt-1 text-xs text-red-600">{errors.transactionType}</p>}
          </div>

          {/* Currency */}
          <div>
            <label className="block text-sm mb-1">Currency</label>
            <input
              className={inputCls(errors.currency)}
              value={form.currency}
              onChange={(e) => setField('currency', e.target.value.toUpperCase())}
              placeholder="USD"
            />
            {errors.currency && <p className="mt-1 text-xs text-red-600">{errors.currency}</p>}
          </div>

          {/* Transaction Fee (2dp) */}
          <div>
            <label className="block text-sm mb-1">Transaction Fee</label>
            <input
              className={inputCls(errors.transactionFee)}
              value={form.transactionFee}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^\d{0,9}(\.\d{0,2})?$/.test(val)) setField('transactionFee', val);
              }}
              placeholder="e.g. 2.50"
              inputMode="decimal"
            />
            {errors.transactionFee && <p className="mt-1 text-xs text-red-600">{errors.transactionFee}</p>}
          </div>

          {/* Minimum / Maximum Value (✅ 3dp) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Minimum Value</label>
              <input
                className={inputCls(errors.minimumValue)}
                value={form.minimumValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d{0,9}(\.\d{0,3})?$/.test(val)) setField('minimumValue', val);
                }}
                placeholder="10.000"
                inputMode="decimal"
              />
              {errors.minimumValue && <p className="mt-1 text-xs text-red-600">{errors.minimumValue}</p>}
            </div>
            <div>
              <label className="block text-sm mb-1">Maximum Value</label>
              <input
                className={inputCls(errors.maximumValue)}
                value={form.maximumValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d{0,9}(\.\d{0,3})?$/.test(val)) setField('maximumValue', val);
                }}
                placeholder="10000.000"
                inputMode="decimal"
              />
              {errors.maximumValue && <p className="mt-1 text-xs text-red-600">{errors.maximumValue}</p>}
            </div>
          </div>

          {/* Minimum Denomination (4dp) */}
          <div>
            <label className="block text-sm mb-1">Minimum Denomination</label>
            <input
              className={inputCls(errors.minimumDenomination)}
              value={form.minimumDenomination}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^\d{0,9}(\.\d{0,4})?$/.test(val)) setField('minimumDenomination', val);
              }}
              placeholder="0.0100"
              inputMode="decimal"
            />
            {errors.minimumDenomination && (
              <p className="mt-1 text-xs text-red-600">{errors.minimumDenomination}</p>
            )}
          </div>

          {/* Reference Prefix */}
          <div>
            <label className="block text-sm mb-1">Reference Prefix</label>
            <input
              className={inputCls(errors.transactionReferencePrefix)}
              value={form.transactionReferencePrefix}
              onChange={(e) => setField('transactionReferencePrefix', e.target.value.toUpperCase())}
              placeholder="TXN"
            />
            {errors.transactionReferencePrefix && (
              <p className="mt-1 text-xs text-red-600">{errors.transactionReferencePrefix}</p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm mb-1">Status</label>
            <select
              className={inputCls()}
              value={form.status}
              onChange={(e) => setField('status', e.target.value as 'true' | 'false')}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTransaction;
