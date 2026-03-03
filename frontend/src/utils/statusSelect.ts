export const StatusSelect: Record<number, string> = {
    1: "Completed",
    2: "Failed",
    3: "Pending",
    4: "Fulfilment Failed",
    5: "Manually Completed",
    6: "Refunded",
    7: "Refunded Requested",
    8: "Refund Failed",
    9: "Pending Verification",
    10: "Pending Collection",
    11: "N/A",
    12: "Rejected",
    13: "Cancelled",
  };
  
  export const statusSelectOptions = [
    { label: "All", value: undefined as number | undefined },
    ...Object.entries(StatusSelect)
      .map(([value, label]) => ({ label, value: Number(value) }))
      .sort((a, b) => (a.value ?? 0) - (b.value ?? 0)),
  ];