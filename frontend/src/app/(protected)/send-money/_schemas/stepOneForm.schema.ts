import React from "react";
import * as yup from "yup";

// ✅ Strip commas/spaces and convert to number
const asNumber = (v: unknown): number =>
  typeof v === "string"
    ? Number(v.replace(/[,\s]/g, ""))
    : typeof v === "number"
    ? v
    : NaN;

export const stepOneFormSchema = yup.object().shape({
  // For this flow we always use Cash USD receive method
  receiveMethod: yup
    .string()
    .required("You have to choose one receive method")
    .oneOf(["Cash USD"], "You have to choose one receive method"),

  // 💰 You Send (GBP)
  sender: yup
    .string()
    .required("Amount is required")
    .test("sender-valid", "Enter a valid GBP amount", (value) => {
      const num = asNumber(value);
      return Number.isFinite(num) && num > 0;
    }),

  // 💵 They Receive (USD)
  // NOTE: Range + step (min/max/minimumDenomination) are validated
  // from the transaction-config API in the component onSubmit.
  receiver: yup
    .string()
    .required("Amount is required")
    .test("receiver-valid", "Enter a valid USD amount", (value) => {
      const num = asNumber(value);
      return Number.isFinite(num) && num > 0;
    }),
});

export type StepOneFormValues = yup.InferType<typeof stepOneFormSchema>;
