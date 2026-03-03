import * as yup from "yup";

export const stepThreeFormSchema = yup.object({
  firstName: yup.string().required("First name is required"),
  lastName: yup.string().required("Last name is required"),
  mobileNumber: yup.string().required("Mobile number is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  billingAddress: yup.string().required("Billing address is required"),
  city: yup.string().required("City is required"),
  stateProvince: yup.string().required("State is required"),

  useNewCard: yup.boolean().default(false),

  selectedCardId: yup
    .string()
    .nullable()
    .default(null)
    .when("useNewCard", {
      is: false,
      then: (schema) =>
        schema.required("Please choose a saved card or switch to New card"),
      otherwise: (schema) => schema.nullable(),
    }),

  // ✅ CARD NUMBER – digits only, exactly 16
  cardNumber: yup
    .string()
    .when("useNewCard", {
      is: true,
      then: (schema) =>
        schema
          .required("Card number is required")
          .matches(/^\d{16}$/, "Card number must be exactly 16 digits"),
      otherwise: (schema) => schema.optional(),
    }),

  // ✅ SINGLE EXPIRY FIELD: MM/YY
  expiry: yup
    .string()
    .when("useNewCard", {
      is: true,
      then: (s) =>
        s
          .required("Expiry is required")
          .matches(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY format") // 01–12
          .test("not-expired", "Card is expired", function (value) {
            if (!value) return false;
            const [mmStr, yyStr] = value.split("/");
            const month = Number(mmStr);
            const year =
              yyStr.length === 2 ? Number(`20${yyStr}`) : Number(yyStr);

            if (!month || !year) return false;

            const now = new Date();
            const thisMonth = now.getMonth() + 1; // 1–12
            const thisYear = now.getFullYear();

            if (year < thisYear) return false;
            if (year === thisYear && month < thisMonth) return false;

            return true;
          }),
      otherwise: (s) => s.optional(),
    }),

  // ✅ CVV – digits only, 3–4
  // Required when using new card OR when using saved card (selectedCardId is set)
  cvv: yup
    .string()
    .test("cvv-required", "CVV is required", function (value) {
      const { useNewCard, selectedCardId } = this.parent;
      // Required if using new card OR if a saved card is selected
      const isRequired = useNewCard || (selectedCardId !== null && selectedCardId !== undefined && selectedCardId !== "");
      
      if (!isRequired) {
        return true; // Not required, validation passes
      }
      
      // If required, check if value exists and is valid
      if (!value || value.trim() === "") {
        return this.createError({ message: "CVV is required" });
      }
      
      // Check format: 3-4 digits
      if (!/^\d{3,4}$/.test(value)) {
        return this.createError({ message: "CVV must be 3–4 digits" });
      }
      
      return true;
    }),

  nameOnCard: yup
    .string()
    .when("useNewCard", {
      is: true,
      then: (s) =>
        s
          .required("Name on card is required")
          .matches(
            /^[A-Za-z]{2,}( [A-Za-z]{2,})+$/,
            "Enter first name add space then last name (letters only)"
          ),
      otherwise: (s) => s.optional(),
    }),
});

// ✅ Updated type
export type StepThreeFormValues = {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  billingAddress: string;
  city: string;
  stateProvince: string;
  useNewCard: boolean;
  selectedCardId?: string | null;
  cardNumber?: string; // 16 digits
  expiry?: string;     // "MM/YY"
  cvv?: string;        // 3–4 digits
  nameOnCard?: string;
};
