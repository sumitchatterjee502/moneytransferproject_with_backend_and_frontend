'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { type EditTransactionConfigPayload } from '@/lib/api/admin/transactionConfig';
import type { ApiRow } from './TransactionConfig';

type Props = {
  row: ApiRow;
  onSave: (payload: EditTransactionConfigPayload) => void | Promise<void>;
  onCancel: () => void;
};

type FormState = {
  transactionType: string;   // read-only
  currency: string;          // read-only
  transactionFee: string;    // editable (2dp)
  minimumValue: string;      // editable (2dp)
  maximumValue: string;      // editable (2dp)
  minimumDenomination: string; // editable (4dp)
  transactionReferencePrefix: string;
  status: 'true' | 'false';
};

type Errors = Partial<Record<keyof FormState, string>>;

// helpers to normalize API strings
function norm2(v?: string) {
  const n = Number(v ?? '');
  return Number.isFinite(n) ? n.toFixed(2) : (v ?? '');
}
function norm4(v?: string) {
  const n = Number(v ?? '');
  return Number.isFinite(n) ? n.toFixed(4) : (v ?? '');
}

// Helper to parse priceList - handles both array and JSON string format
function parsePriceList(priceList: string[] | string | undefined): string[] {
  if (!priceList) return [];
  
  // If it's already an array, return it
  if (Array.isArray(priceList)) {
    return [...priceList];
  }
  
  // If it's a string, try to parse it as JSON
  if (typeof priceList === 'string') {
    try {
      const parsed = JSON.parse(priceList);
      if (Array.isArray(parsed)) {
        return parsed.map(item => String(item));
      }
    } catch (e) {
      // If parsing fails, treat as a single value or return empty
      console.warn('Failed to parse priceList as JSON:', e);
    }
  }
  
  return [];
}

const EditTransaction: React.FC<Props> = ({ row, onSave, onCancel }) => {
  // normalize API values once
  const initial: FormState = useMemo(
    () => ({
      transactionType: row.transactionType,
      currency: row.currency,
      transactionFee: norm2(row.transactionFee),          // 2dp
      minimumValue: norm2(row.minimumValue),              // 2dp
      maximumValue: norm2(row.maximumValue),              // 2dp
      minimumDenomination: norm4(row.minimumDenomination),// 4dp
      transactionReferencePrefix: row.transactionReferencePrefix ?? '',
      status: row.status ? 'true' : 'false',
    }),
    [row]
  );

  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [itemError, setItemError] = useState<string>('');
  // Initialize items from API response (handle both priceList and pricelist, array or JSON string)
  const initialItems = useMemo(() => {
    const priceList = row.priceList || row.pricelist;
    return parsePriceList(priceList);
  }, [row]);
  const [items, setItems] = useState<string[]>(initialItems);

  // ZWG Price List state
  const [inputValueZwg, setInputValueZwg] = useState('');
  const [itemErrorZwg, setItemErrorZwg] = useState<string>('');
  const initialItemsZwg = useMemo(() => {
    const priceListZwg = row.priceListZwg || row.pricelistZwg;
    return parsePriceList(priceListZwg);
  }, [row]);
  const [itemsZwg, setItemsZwg] = useState<string[]>(initialItemsZwg);

  useEffect(() => {
    setForm(initial);
    // Update items when row changes (in case priceList/pricelist is updated)
    const priceList = row.priceList || row.pricelist;
    const parsedItems = parsePriceList(priceList);
    setItems(parsedItems);
    
    // Update ZWG items when row changes
    const priceListZwg = row.priceListZwg || row.pricelistZwg;
    const parsedItemsZwg = parsePriceList(priceListZwg);
    setItemsZwg(parsedItemsZwg);
  }, [initial, row]);

  const setField = (k: keyof FormState, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const inputCls = (err?: string) =>
    `w-full border rounded-lg px-3 py-2 ${err ? 'border-red-500' : 'border-gray-300'}`;

  const validate = (f: FormState): Errors => {
    const e: Errors = {};
    // allow empty until submit; enforce numbers here
    if (!/^\d+(\.\d{1,2})?$/.test(f.transactionFee)) e.transactionFee = 'Enter a number (max 2 decimals).';
    if (!/^\d+(\.\d{1,2})?$/.test(f.minimumValue)) e.minimumValue = 'Enter a number (max 2 decimals).';
    if (!/^\d+(\.\d{1,2})?$/.test(f.maximumValue)) e.maximumValue = 'Enter a number (max 2 decimals).';
    if (!/^\d+(\.\d{1,4})?$/.test(f.minimumDenomination)) e.minimumDenomination = 'Enter a number (up to 4 decimals).';

    const min = Number(f.minimumValue || 0);
    const max = Number(f.maximumValue || 0);
    if (!e.minimumValue && min <= 0) e.minimumValue = 'Must be > 0.';
    if (!e.maximumValue && max <= 0) e.maximumValue = 'Must be > 0.';
    if (!e.minimumValue && !e.maximumValue && max < min) e.maximumValue = 'Must be ≥ Min Value.';

    if (!f.transactionReferencePrefix?.trim()) e.transactionReferencePrefix = 'Required.';
    return e;
  };

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submitting) return;

    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    const payload: EditTransactionConfigPayload = {
      id: row.id,
      transactionFee: Number(form.transactionFee),
      minimumValue: Number(form.minimumValue),
      maximumValue: Number(form.maximumValue),
      minimumDenomination: Number(form.minimumDenomination),
      transactionReferencePrefix: form.transactionReferencePrefix.trim(),
      status: form.status === 'true',
      priceList: items.length > 0 ? items : undefined,
      priceListZwg: itemsZwg.length > 0 ? itemsZwg : undefined,
    };

    setSubmitting(true);
    try {
      await onSave(payload);
    } finally {
      setSubmitting(false);
    }
  }

  // optional: normalize display to correct precision on blur
  const blur2 = (k: keyof FormState) => () =>
    setField(k, norm2(form[k] as string));
  const blur4 = (k: keyof FormState) => () =>
    setField(k, norm4(form[k] as string));

  const handleAddItem = () => {
    const trimmedValue = inputValue.trim();
    setItemError(''); // Clear previous error
    
    if (!trimmedValue) {
      return;
    }

    // Validate that the value is a number
    const numValue = Number(trimmedValue);
    if (isNaN(numValue) || !isFinite(numValue)) {
      setItemError('Please enter a valid number.');
      return;
    }

    // Get minimum and maximum values from form
    const minValue = Number(form.minimumValue);
    const maxValue = Number(form.maximumValue);

    // Check if minimum and maximum values are valid numbers
    if (isNaN(minValue) || isNaN(maxValue)) {
      setItemError('Please set valid minimum and maximum values first.');
      return;
    }

    // Validate that the value is between minimum and maximum
    if (numValue < minValue) {
      setItemError(`Value must be at least ${minValue.toFixed(2)} (minimum value).`);
      return;
    }

    if (numValue > maxValue) {
      setItemError(`Value must not exceed ${maxValue.toFixed(2)} (maximum value).`);
      return;
    }

    // Check if the value already exists (case-insensitive check)
    setItems((prev) => {
      const exists = prev.some(item => {
        const itemNum = Number(item.trim());
        return !isNaN(itemNum) && itemNum === numValue;
      });
      if (exists) {
        setItemError('This value already exists in the list.');
        return prev;
      }
      return [...prev, trimmedValue];
    });
    setInputValue('');
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddItem();
    }
  };

  // ZWG Price List handlers
  const handleAddItemZwg = () => {
    const trimmedValue = inputValueZwg.trim();
    setItemErrorZwg(''); // Clear previous error
    
    if (!trimmedValue) {
      return;
    }

    // Validate that the value is a number
    const numValue = Number(trimmedValue);
    if (isNaN(numValue) || !isFinite(numValue)) {
      setItemErrorZwg('Please enter a valid number.');
      return;
    }

    // Get minimum and maximum values from form
    const minValue = Number(form.minimumValue);
    const maxValue = Number(form.maximumValue);

    // Check if minimum and maximum values are valid numbers
    if (isNaN(minValue) || isNaN(maxValue)) {
      setItemErrorZwg('Please set valid minimum and maximum values first.');
      return;
    }

    // Validate that the value is between minimum and maximum
    if (numValue < minValue) {
      setItemErrorZwg(`Value must be at least ${minValue.toFixed(2)} (minimum value).`);
      return;
    }

    if (numValue > maxValue) {
      setItemErrorZwg(`Value must not exceed ${maxValue.toFixed(2)} (maximum value).`);
      return;
    }

    // Check if the value already exists
    setItemsZwg((prev) => {
      const exists = prev.some(item => {
        const itemNum = Number(item.trim());
        return !isNaN(itemNum) && itemNum === numValue;
      });
      if (exists) {
        setItemErrorZwg('This value already exists in the list.');
        return prev;
      }
      return [...prev, trimmedValue];
    });
    setInputValueZwg('');
  };

  const handleRemoveItemZwg = (index: number) => {
    setItemsZwg((prev) => prev.filter((_, i) => i !== index));
  };

  const handleKeyPressZwg = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddItemZwg();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-lg">
        <h2 className="text-lg font-semibold mb-4">Edit Transaction Config</h2>

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {/* Read-only: Transaction Type & Currency */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Transaction Type</label>
              <input className="w-full border rounded-lg px-3 py-2 bg-gray-100" value={form.transactionType} readOnly />
            </div>
            <div>
              <label className="block text-sm mb-1">Currency</label>
              <input className="w-full border rounded-lg px-3 py-2 bg-gray-100" value={form.currency} readOnly />
            </div>
          </div>

          {/* Editable fields */}
          {/* <div>
            <label className="block text-sm mb-1">Transaction Fee</label>
            <input
              className={inputCls(errors.transactionFee)}
              value={form.transactionFee}
              onChange={(e) => setField('transactionFee', e.target.value)}  
              onBlur={blur2('transactionFee')}
              placeholder="e.g., 3.00"
              inputMode="decimal"
            />
            {errors.transactionFee && <p className="mt-1 text-xs text-red-600">{errors.transactionFee}</p>}
          </div> */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Minimum Value</label>
              <input
                className={inputCls(errors.minimumValue)}
                value={form.minimumValue}
                onChange={(e) => setField('minimumValue', e.target.value)}   
                onBlur={blur2('minimumValue')}
                placeholder="15.00"
                inputMode="decimal"
              />
              {errors.minimumValue && <p className="mt-1 text-xs text-red-600">{errors.minimumValue}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Maximum Value</label>
              <input
                className={inputCls(errors.maximumValue)}
                value={form.maximumValue}
                onChange={(e) => setField('maximumValue', e.target.value)}   
                onBlur={blur2('maximumValue')}
                placeholder="15000.00"
                inputMode="decimal"
              />
              {errors.maximumValue && <p className="mt-1 text-xs text-red-600">{errors.maximumValue}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Minimum Denomination</label>
            <input
              className={inputCls(errors.minimumDenomination)}
              value={form.minimumDenomination}
              onChange={(e) => setField('minimumDenomination', e.target.value)} 
              onBlur={blur4('minimumDenomination')}
              placeholder="0.05"
              inputMode="decimal"
            />
            {errors.minimumDenomination && (
              <p className="mt-1 text-xs text-red-600">{errors.minimumDenomination}</p>
            )}
          </div>

          <div>
            <label className="block text-sm mb-1">Reference Prefix</label>
            <input
              className={inputCls(errors.transactionReferencePrefix)}
              value={form.transactionReferencePrefix}
              onChange={(e) => setField('transactionReferencePrefix', e.target.value.toUpperCase())}
              placeholder="TXN_UPD"
            />
            {errors.transactionReferencePrefix && (
              <p className="mt-1 text-xs text-red-600">{errors.transactionReferencePrefix}</p>
            )}
          </div>


            {form.transactionType !== 'SEND_MONEY' ? (
              <>
                <div>
                  <label className="block text-sm mb-1">Add USD Price List</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      className={inputCls(itemError)}
                      value={inputValue}
                      onChange={(e) => {
                        setInputValue(e.target.value);
                        setItemError(''); // Clear error when user types
                      }}
                      onKeyPress={handleKeyPress}
                      placeholder="Enter price..."
                      inputMode="decimal"
                    />
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4a2573] transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  {itemError && <p className="mt-1 text-xs text-red-600">{itemError}</p>}
                  {items.length > 0 && (
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {items.map((item, index) => (
                        <div key={index} className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
                          <span className="truncate flex-1">{item}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="cursor-pointer ml-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full p-1 transition-colors flex-shrink-0"
                            aria-label="Remove item"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm mb-1">Add ZWG Price List</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      className={inputCls(itemErrorZwg)}
                      value={inputValueZwg}
                      onChange={(e) => {
                        setInputValueZwg(e.target.value);
                        setItemErrorZwg(''); // Clear error when user types
                      }}
                      onKeyPress={handleKeyPressZwg}
                      placeholder="Enter price..."
                      inputMode="decimal"
                    />
                    <button
                      type="button"
                      onClick={handleAddItemZwg}
                      className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4a2573] transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  {itemErrorZwg && <p className="mt-1 text-xs text-red-600">{itemErrorZwg}</p>}
                  {itemsZwg.length > 0 && (
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {itemsZwg.map((item, index) => (
                        <div key={index} className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
                          <span className="truncate flex-1">{item}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItemZwg(index)}
                            className="cursor-pointer ml-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full p-1 transition-colors flex-shrink-0"
                            aria-label="Remove item"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          

          
            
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
              {submitting ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTransaction;
