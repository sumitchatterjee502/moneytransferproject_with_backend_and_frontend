import React from 'react';
import Image from 'next/image';
interface AuthLayoutProps {
    children: React.ReactNode;
}

export default function AuthLayout({ children }: Readonly<AuthLayoutProps>) {
    return (
        <div className="min-h-screen font-['Kumbh_Sans']">
            <div className="flex flex-col">
                <div className="min-h-screen items-center flex lg:p-[25px] p-[15px] gap-5 max-w-[1920px] mx-auto w-full">
                    <div className="rounded-[40px] h-[650px] overflow-hidden max-w-[825px] w-full hidden lg:block xl:max-w-[700px] lg:max-w-[550px]">
                    <Image
                        src="/images/login_pic.jpg"
                        alt="Login Illustration"
                        width={825}
                        height={600}
                        className="w-full h-full object-cover"
                        priority
                    />
                    </div>
                        {children}
                </div>

                <div className="bg-[#6634B1] p-[16px] sm:p-[24px] text-center text-[#fff] text-[14px] sm:text-[16px] mt-auto">
                    <p>&copy; 2025 Senditoo</p>
                </div>
            </div>
        </div>
    );
}
