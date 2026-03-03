// import { SignInForm } from "@/app/(auth)/components/signin-form";
import { Login } from "../_components/Login";

export default function SignInPage() {
  // return <SignInForm />;
  return (
    <div className="w-full">
      <div className="bg-white rounded-lg w-full max-w-[625px] mx-auto lg:py-[50px] sm:py-[40px] py-[20px]">
        <Login />
      </div>
    </div>
  );
}