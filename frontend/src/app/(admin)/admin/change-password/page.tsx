'use client';
import { ChangePassword } from "./_components/ChangePassword";
import AdminLayout from '../AdminLayout';

export default function ChangePasswordPage () {
    return (
        <AdminLayout>
            <div className="bg-white rounded-lg w-full max-w-[500px] mx-auto lg:p-[50px] sm:p-[40px] p-[0px] sm:shadow-lg shadow-none">

                <ChangePassword />
            </div>
        </AdminLayout>
    );
}