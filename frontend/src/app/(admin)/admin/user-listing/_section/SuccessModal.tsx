// src/app/admin/user-listing/_section/SuccessModal.tsx
import React from 'react';

type SuccessModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const SuccessModal: React.FC<SuccessModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-10 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 shadow-lg max-w-sm w-full">
        <h2 className="text-xl font-semibold">User Deleted</h2>
        <p className="mt-4">The user has been successfully deleted.</p>
        <div className="mt-6 flex justify-end">
          <button
            className="px-4 py-2 bg-green-600 text-white rounded-md"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;
