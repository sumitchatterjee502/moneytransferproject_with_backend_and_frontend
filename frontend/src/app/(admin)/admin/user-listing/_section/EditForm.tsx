'use client';
import React, { useState } from 'react';
import { User } from '../../customers/page.client';

interface EditFormProps {
    user: User | null;
    onSave: (formData: {
        firstName: string;
        lastName: string;
        email: string;
        mobile: string;
        password?: string;
        countryCode: string;
    }) => void;
    onCancel: () => void;
}

const EditForm: React.FC<EditFormProps> = ({ user, onSave, onCancel }) => {
    const [firstName, setFirstName] = useState(user?.username.split(' ')[0] || '');
    const [lastName, setLastName] = useState(user?.username.split(' ').slice(1).join(' ') || '');
    const [email, setEmail] = useState(user?.email || '');
    const [mobile, setMobile] = useState(user?.mobile || '');
    const [password, setPassword] = useState('');
    const [countryCode, setCountryCode] = useState('+91');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ firstName, lastName, email, mobile, password, countryCode });
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
                <h2 className="text-xl font-semibold mb-4">Edit User</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm">First Name</label>
                        <input
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                        />
                    </div>
                    <div>
                        <label className="block text-sm">Last Name</label>
                        <input
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                        />
                    </div>
                    <div>
                        <label className="block text-sm">Country Code</label>
                        <input
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                        />
                    </div>
                    <div>
                        <label className="block text-sm">Mobile</label>
                        <input
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                        />
                    </div>


                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-4 py-2 rounded border"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-[#5B2E91] text-white"
                        >
                            Save
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditForm;
