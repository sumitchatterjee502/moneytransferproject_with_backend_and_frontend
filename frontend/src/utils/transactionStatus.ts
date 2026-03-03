export const TransactionStatus: Record<string, string> = {
  "1": "Completed",
  "2": "Failed",
  "3": "Pending",
  "4": "Fulfilment Failed",
  "5": "Manually Completed",
  "6": "Refunded",
  "7": "Refunded Requested",
  "8": "Refund Failed",
  "9": "Pending Verification",
  "10": "Pending Collection",
  "11": "N/A",
  "12": "Rejected",
  "13": "Cancelled",
};

function formatStatus(s?: string | number | null) {
  if (s === null || s === undefined || s === "") return "N/A";
  return TransactionStatus[String(s)] ?? "N/A";
}
