import React from 'react'


const DashboardListing = () => {

  return (

          <div className="bg-white rounded-2xl shadow-md border border-[#E5E4F1]">
            <div className="p-4 border-b border-[#E5E4F1] bg-[#F9F9FC] rounded-t-2xl">
              <h2 className="text-[18px] font-semibold text-[#5B2E91]">Production Notes</h2>
            </div>
            <div className="overflow-x-auto rounded-b-2xl">
              <table className="lg:w-[100%] w-[1000px] text-left text-sm text-[#444]">
                <thead className="bg-[#F4F1FA] text-[#5B2E91] text-sm uppercase ">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Note</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">Created Date</th>
                    <th className="px-6 py-3 font-semibold">File/Attachment</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="hover:bg-[#F8F5FF] transition">
                    <td className="px-6 py-4">Make UAT deployment for Indigo Card Issuan...</td>
                    <td className="px-6 py-4 font-medium text-[#C49A00]">On Hold</td>
                    <td className="px-6 py-4">17/02/2024</td>
                    <td className="px-6 py-4 space-x-3">
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">Download</a>
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">View</a>
                    </td>
                  </tr>
                  <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                    <td className="px-6 py-4">Make UAT deployment for Indigo Card Issuan...</td>
                    <td className="px-6 py-4 font-medium text-[#2E7D32]">In Progress</td>
                    <td className="px-6 py-4">17/02/2024</td>
                    <td className="px-6 py-4 space-x-3">
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">Download</a>
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">View</a>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#F8F5FF] transition">
                    <td className="px-6 py-4">Make UAT deployment for Indigo Card Issuan...</td>
                    <td className="px-6 py-4 font-medium text-[#C53030]">Blocked</td>
                    <td className="px-6 py-4">17/02/2024</td>
                    <td className="px-6 py-4 space-x-3">
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">Download</a>
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">View</a>
                    </td>
                  </tr>
                  <tr className="bg-[#FAF9FF] hover:bg-[#F3EBFF] transition">
                    <td className="px-6 py-4">Make UAT deployment for Indigo Card Issuan...</td>
                    <td className="px-6 py-4 font-medium text-[#C49A00]">On Hold</td>
                    <td className="px-6 py-4">17/02/2024</td>
                    <td className="px-6 py-4 space-x-3">
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">Download</a>
                      <a href="#" className="text-[#5B2E91] font-medium hover:underline">View</a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>


          </div>

  )
}

export default DashboardListing
