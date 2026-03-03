'use client';
import React, { useState } from 'react';
import type { CreateOperatorPayload } from '@/lib/api/admin/operator';

type Props = {
    onSave: (data: CreateOperatorPayload) => void;
    onCancel: () => void;
};

const AddForm: React.FC<Props> = ({ onSave, onCancel }) => {
    const [form, setForm] = useState<CreateOperatorPayload>({
        firstName: '',
        lastName: '',
        email: '',
        mobile: '',
        countryCode: '', // keep empty initially
    });
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
            await onSave(form); // this triggers the alert, close, and refresh
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
                <h2 className="text-lg font-semibold mb-4">Create User</h2>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label className="block text-sm mb-1">First Name</label>
                        <input
                            name="firstName"
                            value={form.firstName}
                            onChange={handleChange}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="First name"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1">Last Name</label>
                        <input
                            name="lastName"
                            value={form.lastName}
                            onChange={handleChange}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="Last name"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1">Email</label>
                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="email@example.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1">Mobile</label>
                        <input
                            name="mobile"
                            value={form.mobile}
                            onChange={handleChange}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="Phone number"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1">Country Code</label>
                        <input
                            name="countryCode"
                            value={form.countryCode}
                            onChange={handleChange}
                            className="w-full border rounded-lg px-3 py-2"
                            placeholder="+91"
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
                            {submitting ? "Creating..." : "Create"}
                        </button>

                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddForm;
