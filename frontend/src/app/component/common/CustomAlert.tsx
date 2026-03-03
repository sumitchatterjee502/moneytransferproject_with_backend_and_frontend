'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  open: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  duration?: number;
  closeOnOverlay?: boolean;
  closeOnEsc?: boolean;
};

export default function CustomAlert({
  open,
  title = 'Alert',
  message,
  onClose,
  onConfirm,
  confirmText = 'OK',
  cancelText = 'Cancel',
  duration,
  closeOnOverlay = true,
  closeOnEsc = true,
}: Props) {
  // Auto-close only when open
  useEffect(() => {
    if (!open || !duration) return;
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [open, duration, onClose]);

  // ESC to close (only when open)
  useEffect(() => {
    if (!open || !closeOnEsc) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeOnEsc, onClose]);

  // Robust scroll lock/unlock driven by `open`
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;

    if (open) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = prevBody || '';
      document.documentElement.style.overflow = prevHtml || '';
    }

    // Ensure unlock on unmount as well
    return () => {
      document.body.style.overflow = prevBody || '';
      document.documentElement.style.overflow = prevHtml || '';
    };
  }, [open]);

  // Render nothing when closed, but AFTER hooks have run
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={closeOnOverlay ? onClose : undefined}
      />
      <div className="relative bg-white w-[92%] max-w-lg rounded-xl shadow-2xl p-6">
        <button
          className="absolute top-3 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>

        <h2 className="text-lg font-semibold text-gray-900 mb-3">{title}</h2>
        <p className="text-sm text-gray-700">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          {onConfirm && (
            <button
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              onClick={onClose}
            >
              {cancelText}
            </button>
          )}
          <button
            className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white hover:bg-[#4A2379]"
            onClick={onConfirm ?? onClose}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
