import React from 'react'

// interface Transactions {
//     id: number,
//     transactionRef: string,
//     paymentRef: string,
//     amount: string,
//     currency: string,
//     message: string
// }

interface TransactionResponse {
  otherTransactions: any[];
}

const OtherTransaction:React.FC<TransactionResponse> = ({otherTransactions}) => {
  return (
       <div className="w-full bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* <!-- Header --> */}
      <div className="bg-[#6634B1] sm:px-6 px-3 sm:py-4 py-2">
        <h2 className="text-white sm:text-lg text-md font-semibold">
          Other Transactions
        </h2>
      </div>

      {/* <!-- Transactions Table --> */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-[#444]">
          <thead className="bg-[#FAF9FF] text-left">
            <tr>
              <th className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                TransactionRef

              </th>
              <th className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                Payment Ref
              </th>
              <th className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                Amount
              </th>
              <th className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                Currency
              </th>
              <th className="sm:px-6 px-3 sm:py-4 py-2 font-semibold text-[#6634B1]">
                Message
              </th>
            </tr>
          </thead>
          <tbody>
            {otherTransactions.map((txn) => (
              <tr
                key={txn.id}
                className="hover:bg-[#F8F5FF] transition border-b"
              >
                <td className="sm:px-6 px-3 sm:py-4 py-2">{txn.transactionRef}</td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{txn.paymentRef}</td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{txn.amount}</td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{txn.currency}</td>
                <td className="sm:px-6 px-3 sm:py-4 py-2">{txn.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  
  )
}

export default OtherTransaction
