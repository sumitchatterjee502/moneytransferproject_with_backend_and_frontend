'use client';
import React from 'react';

export function SearchBox({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex gap-2">
      <input
        className="border rounded-lg px-3 py-2"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit?.(value.trim())}
      />
      <button className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white cursor-pointer" onClick={() => onSubmit?.(value.trim())}>
        Search
      </button>
    </div>
  );
}

export function StatusSelect({
  value,
  onChange,
  options,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  options?: Array<{ label: string; value: number | undefined }>;
}) {
  const opts =
    options ?? [
      { label: 'All', value: undefined },
      { label: 'Active', value: 1 },
      { label: 'Inactive', value: 0 },
    ];

  // Force the controlled value to a string: '' for undefined, otherwise the number as string
  const controlledValue = value === undefined ? '' : String(value);

  return (
    <select
      className="border rounded-lg px-3 py-2 cursor-pointer text-[14px]"
      value={controlledValue}
      onChange={(e) => {
        const raw = e.target.value; // always a string
        if (raw === '') {
          onChange(undefined);      // All
        } else {
          const n = parseInt(raw, 10);
          onChange(Number.isNaN(n) ? undefined : (n as unknown as number));
        }
      }}
    >
      {opts.map((o) => {
        const v = o.value === undefined ? '' : String(o.value);
        return (
          <option key={v} value={v}>
            {o.label}
          </option>
        );
      })}
    </select>
  );
}
