// src/app/(protected)/send-money/payment-failed/page.tsx

import PaymentFailedPage from "./_section/failed";

export default function PaymentFailedRoute({
  searchParams,
}: {
  searchParams: { txnId?: string };
}) {
  const txnId = searchParams.txnId ?? "";
  return <PaymentFailedPage txnId={txnId} />;
}
