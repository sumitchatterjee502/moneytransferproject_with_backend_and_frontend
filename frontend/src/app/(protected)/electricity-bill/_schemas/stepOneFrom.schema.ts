// src/app/(protected)/electricity-bill/_schemas/stepOneForm.schema.ts
import * as yup from "yup";

export const stepOneFormSchema = yup.object().shape({
  meterNumber: yup
    .string()
    .required("Meter number is required")
    .min(11, "Meter number must be at least 11 digits")
    .matches(/^[0-9]+$/, "Meter number must contain only numbers"),

  mobileNumber: yup
    .string()
    .required("Mobile number is required")
    .test("ten-digit-validation", "Invalid mobile format", (value) => {
      if (!value) return false;
      if (/^0\d{10}$/.test(value)) {
        return true;
      }
      return value.length < 11;
    }),

  networkProvider: yup.string().optional(),

  currency: yup
    .string()
    .oneOf(["USD", "ZIG"], "Invalid currency selected")
    .required("Currency is required"),

  voucher: yup.string().required("Please select a voucher amount"),

  // Just check that it's a number when voucher === "own".
  customAmount: yup
    .string()
    .optional()
    .when("voucher", {
      is: (voucher: string) => voucher === "own",
      then: (schema) =>
        schema
          .required("Custom amount is required")
          .matches(
            /^\d+(\.\d{1,2})?$/,
            "Invalid amount entered (max 2 decimal places)"
          ),
      otherwise: (schema) => schema.optional(),
    }),

  recipientName: yup.string().required("Recipient name is required"),
  recipientAddress: yup.string(),
});

export type StepOneFormValues = {
  meterNumber: string;
  mobileNumber: string;
  networkProvider?: string;
  currency: "USD" | "ZIG";
  voucher: string;
  customAmount?: string;
  recipientName: string;
  recipientAddress: string;
};
