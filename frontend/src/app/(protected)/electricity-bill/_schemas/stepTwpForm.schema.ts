import * as yup from "yup";

export const stepTwoFormSchema = yup.object({
  recipientName: yup.string().required("Recipient name is required"),
  meterNumber: yup.string().required("Meter number is required"),
  mobileNumber: yup.string().required("Mobile number is required"),
  // address: yup.string().required() // Removed since it's not used in the form
});

export type StepTwoFormValues = yup.InferType<typeof stepTwoFormSchema>;
