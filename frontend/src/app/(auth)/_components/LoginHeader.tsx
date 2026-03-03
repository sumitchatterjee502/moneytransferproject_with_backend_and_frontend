import React from "react";
import Image from "next/image";

const LoginHeader: React.FC = () => (
  <div className="mb-[10px] text-center mx-auto lg:max-w-[238px] md:max-w-[200px] sm:max-w-[180px] max-w-[150px]">
    <Image
      src="/images/logo.png"
      alt="Logo"
      width={825}
      height={600}
      className="w-full h-auto"
    />
  </div>
);

export default LoginHeader;