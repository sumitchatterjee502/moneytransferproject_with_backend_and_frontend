'use client';
import React, { useEffect, useState } from 'react';
import type { CreatePartnerPayload } from '@/lib/api/admin/partner';

type Props = {
  onSave: (data: CreatePartnerPayload) => Promise<void> | void;
  onCancel: () => void;
  formTitle?: string;
  submitLabel?: string;
  initial?: Partial<CreatePartnerPayload> & {
    title?: string;
    connectedWith?: number;
    logo?: string | File;
  };
};

const AddPartnerForm: React.FC<Props> = ({
  onSave,
  onCancel,
  formTitle = 'Create Partner',
  submitLabel = 'Create',
  initial,
}) => {
  const [title, setTitle] = useState('');
  const [connectedWith, setConnectedWith] = useState<number | ''>('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoText, setLogoText] = useState<string>(''); // keep for payload/back-compat
  const [submitting, setSubmitting] = useState(false);

  // preview URL (file OR existing string URL)
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  // field errors
  const [errors, setErrors] = useState<{
    title?: string;
    connectedWith?: string;
    logo?: string;
  }>({});

  // Prefill for edit
  useEffect(() => {
    if (!initial) return;
    if (typeof initial.title === 'string') setTitle(initial.title);
    if (typeof initial.connectedWith === 'number') setConnectedWith(initial.connectedWith);
    if (typeof initial.logo === 'string') {
      setLogoText(initial.logo);
      setPreviewSrc(initial.logo); // show existing logo on edit
    }
    if (initial.logo instanceof File) setLogoFile(initial.logo);
  }, [initial]);

  // Create/revoke object URL when a new file is chosen
  useEffect(() => {
    if (!logoFile) return;
    const url = URL.createObjectURL(logoFile);
    setPreviewSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const clearLogo = () => {
    setLogoFile(null);
    setLogoText('');
    setPreviewSrc(null);
    setErrors((e) => ({ ...e, logo: undefined }));
  };

  const validate = () => {
    const errs: typeof errors = {};
    if (!title.trim()) errs.title = 'Title is required.';
    if (connectedWith === '' || Number.isNaN(Number(connectedWith))) {
      errs.connectedWith = 'Please select a valid service.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;

    setSubmitting(true);
    try {
      const payload: CreatePartnerPayload = {
        title: title.trim(),
        connectedWith: Number(connectedWith),
        // send File if chosen, else fallback to existing URL string if present
        logo: logoFile ?? (logoText.trim() ? logoText.trim() : undefined),
      };
      await onSave(payload);
    } finally {
      setSubmitting(false);
    }
  };

  // Basic validation on file type before setting state (error under field)
  const onFileChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const f = e.target.files?.[0] ?? null;
    if (f && !f.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, logo: 'Please select a valid image file.' }));
      e.target.value = '';
      return;
    }
    setErrors((prev) => ({ ...prev, logo: undefined }));
    setLogoFile(f);
    // if user picks a new file, discard any old URL string
    if (f) setLogoText('');
  };

  const titleInputClass =
    'w-full border rounded-lg px-3 py-2 ' + (errors.title ? 'border-red-500' : 'border-gray-300');
  const selectClass =
    'w-full border rounded-lg px-3 py-2 ' +
    (errors.connectedWith ? 'border-red-500' : 'border-gray-300');
  const fileClass =
    'w-full border rounded-lg px-3 py-2 ' + (errors.logo ? 'border-red-500' : 'border-gray-300');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">{formTitle}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm mb-1">Title</label>
            <input
              className={titleInputClass}
              placeholder="Partner title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'title-error' : undefined}
            />
            {errors.title && (
              <p id="title-error" className="mt-1 text-xs text-red-600">
                {errors.title}
              </p>
            )}
          </div>

          {/* Connected With */}
          <div>
            <label className="block text-sm mb-1">Connected With</label>
            <select
              className={selectClass}
              value={connectedWith === '' ? '' : String(connectedWith)}
              onChange={(e) => {
                const v = e.target.value;
                setConnectedWith(v === '' ? '' : Number(v));
                if (errors.connectedWith) setErrors((prev) => ({ ...prev, connectedWith: undefined }));
              }}
              aria-invalid={Boolean(errors.connectedWith)}
              aria-describedby={errors.connectedWith ? 'connectedwith-error' : undefined}
            >
              <option value="">Select service</option>
              <option value="1">Airtime</option>
              <option value="2">Electricity</option>
              <option value="3">Send Money</option>
            </select>
            {errors.connectedWith && (
              <p id="connectedwith-error" className="mt-1 text-xs text-red-600">
                {errors.connectedWith}
              </p>
            )}
          </div>

          {/* Logo */}
          <div className="space-y-2">
            <label className="block text-sm">Logo</label>
            <input
              type="file"
              accept="image/*"
              className={fileClass}
              onChange={onFileChange}
              aria-invalid={Boolean(errors.logo)}
              aria-describedby={errors.logo ? 'logo-error' : undefined}
            />
            {errors.logo && (
              <p id="logo-error" className="mt-1 text-xs text-red-600">
                {errors.logo}
              </p>
            )}

            {/* Preview */}
            {previewSrc && (
              <div className="mt-2 p-2 flex items-center gap-3">
                <img
                  src={previewSrc}
                  alt="Logo preview"
                  className="h-24 w-24 object-contain rounded"
                />
                {/* <div className="flex-1">
                  <button
                    type="button"
                    onClick={clearLogo}
                    className="mt-1 text-xs underline text-red-600"
                  >
                    Remove
                  </button>
                </div> */}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white disabled:opacity-60"
            >
              {submitting ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPartnerForm;
