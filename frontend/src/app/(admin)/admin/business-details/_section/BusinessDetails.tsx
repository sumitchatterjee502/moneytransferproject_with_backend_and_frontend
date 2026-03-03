'use client'
import React, { useEffect, useState } from 'react'
import {businessDetails} from '../../../../../lib/api/admin/businessPara'
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

type Props = {
  businessParameter: string;
};

interface BusinessData{
    parameter: string,
    value: string,
    description : string
}

const BusinessDetails:React.FC<Props> = ({businessParameter}) => {
    const {data: session} = useSession()
    const access_token = session?.user?.token as string | undefined
    const router = useRouter()
    const [business, setBusiness] = useState<BusinessData | null>(null)

    useEffect(()=>{
        const fetchBusinessDetails = async() =>{
            if(!access_token) return
            try{
                const res = await businessDetails(businessParameter, access_token)
                console.log(res)
                setBusiness(res?.responseData[0])
                
            }catch(err){
                console.log(err)
            }
        }
        fetchBusinessDetails()
    }, [access_token, businessParameter])

    const redirectListingPage = () =>{
      router.push('/admin/business-management')
    }
 return (
    <section className="p-4 lg:p-6 space-y-6 2xl:w-[80%] xl:w-[75%] w-full">
      <div className="w-full bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* <!-- Header --> */}
        <div className="bg-[#6634B1] sm:px-6 px-3 sm:py-4 py-2">
          <h2 className="text-white sm:text-lg text-md font-semibold">
            Business Details
          </h2>
        </div>

        {/* <!-- Details Table --> */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-[#444]">
            <tbody>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                 Business Description
                </td>
                 <td className="sm:px-6 px-3 sm:py-4 py-2">{business?.description}</td>
                {/* <td className="sm:px-6 px-3 sm:py-4 py-2">{`${customer.firstname || ""} ${customer.lastname || ""}`.trim()}</td> */}
              </tr>
              <tr className="hover:bg-[#F8F5FF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Business Parameter
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">
                   {business?.parameter}
                </td>
              </tr>
              <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                <td className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                  Value
                </td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{business?.value}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* <!-- Footer actions --> */}
        <div className="flex justify-end space-x-4 sm:px-6 px-3 sm:py-4 py-2 bg-gray-50 border-t">
          <button className="px-4 py-2 rounded-lg bg-[#F4F1FA] text-[#6634B1] font-medium hover:bg-[#E7E1F5] transition">
            Edit
          </button>
          <button 
         onClick={redirectListingPage}
          className="px-4 py-2 rounded-lg bg-[#6634B1] text-white font-medium hover:bg-[#4A2378] transition">
            Back
          </button>
        </div>
      </div>
    </section>
  );
}

export default BusinessDetails
