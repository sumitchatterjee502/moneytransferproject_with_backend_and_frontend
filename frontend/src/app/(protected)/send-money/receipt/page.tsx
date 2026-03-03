// src/app/(protected)/send-money/receipt/page.tsx

import ProgressBar from "@/app/component/common/ProgressBar";
import TransactionReceipt from "./_components/receipt";

export default function ReceiptPage({
  searchParams,
}: {
  searchParams: { txnId?: string };
}) {
  const txnId = searchParams.txnId ?? "";

  return (
    <>
      <ProgressBar currentStep={3} />
      <TransactionReceipt txnId={txnId} />
    </>
  );
}
