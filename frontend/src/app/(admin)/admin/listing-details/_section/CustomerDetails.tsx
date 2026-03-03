'use client'

import DashboardListing from "@/app/(protected)/transaction-history/_section/DashboardListing";
import { fetchCustomerdetails } from "@/lib/api/admin/customerDetailsApi";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import React, {useState, useEffect, useMemo} from "react";
import OtherTransaction from "./OtherTransaction";

type CustomerDetailsProps = {
  companyId: string;
  fromRoute?: 'customers' | 'operator-management';
};
interface CustomerData {
  userId: string,
  name: string;
  email: string;
  phone: string;
  status: string;
  createdAt: string;
  address: string;
  firstname: string;
  mobile: string;
  lastname: string;
  countryCode: string;
  dob:string;
  city: string;
  country: string;
  postalcode: string;
  isuseractive: number
}



const CustomerDetails:React.FC<CustomerDetailsProps> = ({companyId ,fromRoute}) => {
  console.log("companyId", companyId)

  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [otherTransactions, setOtherTransactions] = useState([])
  console.log(otherTransactions)
  const [loading, setLoading] = useState(true);
  const {data: session} = useSession()
  const token = session?.user.token
  const router = useRouter()
  useEffect(() => {
    const loadCustomer = async () => {
      if(!token) return
      try {
        const res = await fetchCustomerdetails({id: companyId, token});
        console.log("details", res)
        setCustomer(res.data.responseData.user);
        setOtherTransactions(res.data.responseData.otherTransactions)
      } catch (error) {
        console.error("Error fetching customer details:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCustomer();
  }, [companyId, token ]);

  const redirectListingPage = () => {
    if (fromRoute === 'operator-management') {
      router.push('/admin/operator-management');
    } else if (fromRoute === 'customers') {
      router.push('/admin/customers');
    } else {
      // Fallback: go back if we don't know the origin
      router.back();
    }
  };

  if (loading) {
    return <p className="p-4">Loading customer details...</p>;
  }

  if (!customer) {
    return <p className="p-4 text-red-500">No customer details found.</p>;
  }


  return (
    <section className="p-4 lg:p-6 space-y-6 2xl:w-[84%] xl:w-[75%] w-full">
      <div className="w-full bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* <!-- Header --> */}
        <div className="bg-[#6634B1] sm:px-6 px-3 sm:py-4 py-2">
          <h2 className="text-white sm:text-lg text-md font-semibold">
          {fromRoute === "operator-management" ? "Operator Details" : "Customer Details"}
          </h2>
        </div>

        {/* <!-- Details Table --> */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-[#444]">
            <tbody>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Customer Id
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.userId || "N/A"}</td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Customer Name
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{`${customer.firstname || ""} ${customer.lastname || ""}`.trim()}</td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Date of Birth
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.dob || "N/A"}</td>
              </tr>
              <tr className="hover:bg-[#F8F5FF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Email
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">
                   {customer?.email}
                </td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Phone
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.mobile}</td>
              </tr>
              <tr className="hover:bg-[#F8F5FF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Status
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-medium text-[#2E7D32]">
                  {customer.isuseractive === 1 ? "Active" : "Inactive"}
                </td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Created Date
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer.createdAt}</td>
              </tr>
              <tr className="hover:bg-[#F8F5FF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Address
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">
                  {customer.address? customer.address : "N/A"}
                </td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  City
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.city || "N/A"}</td>
              </tr>
               <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Country Code
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.countryCode || "N/A"}</td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Country Name
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.country || "N/A"}</td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Postal Code
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{customer?.postalcode || "N/A"}</td>
              </tr>
            </tbody>
          </table>
          
        </div>
        {/* <!-- Footer actions --> */}
        <div className="flex justify-end space-x-4 sm:px-6 px-3 sm:py-4 py-2 bg-gray-50 border-t">
          {/* <button className="px-4 py-2 rounded-lg bg-[#F4F1FA] text-[#6634B1] font-medium hover:bg-[#E7E1F5] transition">
            Edit
          </button> */}
          <button 
         onClick={redirectListingPage}
          className="px-4 py-2 rounded-lg bg-[#6634B1] text-white font-medium hover:bg-[#4A2378] transition">
            Back
          </button>
        </div>
      </div>
      {/* <OtherTransaction otherTransactions={otherTransactions}/> */}
    </section>
  );
};

export default CustomerDetails;
