import * as yup from "yup";

export const schema = yup.object().shape({
  mobileNumber: yup
    .string()
    .required("Mobile number is required")
    .test("digits-only", "Digits only", (v) => !v || /^\d+$/.test(v))
    // 👇 stay silent while user has typed <11 digits
    .test(
      "len-11-only-on-submit-or-11",
      "Mobile number must be 11 digits (including prefix 0)",
      (v) => {
        if (!v) return true; // let "required" handle empty on submit
        if (v.length < 11) return true; // no error while typing
        return v.length === 11; // enforce length on submit/after 11
      }
    )
    // these only run once we have exactly 11 digits
    .test("format-11", "Invalid mobile format", (v) => {
      if (!v || v.length !== 11) return true;
      return /^0\d{11}$/.test(v);
    })
    .test(
      "prefix-validation",
      "Invalid mobile number prefix for selected network/currency",
      function (value) {
        const { networkProvider, currency } = this.parent as {
          networkProvider?: string;
          currency?: string;
        };
        if (!value || value.length !== 11) return true;

        if (networkProvider === "NetOne" && currency === "USD")
          return /^071/.test(value);
        if (
          networkProvider === "Econet" &&
          (currency === "USD" || currency === "ZWG")
        )
          return /^(077|078)/.test(value);
        if (
          networkProvider === "Telecel" &&
          (currency === "USD" || currency === "ZWG")
        )
          return /^073/.test(value);
        return true;
      }
    ),

  networkProvider: yup
    .string()
    .required("Network provider is required")
    .oneOf(
      ["Econet", "NetOne", "Telecel"],
      "Please select a valid network provider"
    ),

  currency: yup
    .string()
    .required("Currency is required")
    .when("networkProvider", {
      is: "Econet",
      then: (s) =>
        s.oneOf(
          ["USD", "ZWG"],
          "Please select a valid currency for Econet"
        ),
      otherwise: (s) =>
        s.when("networkProvider", {
          is: "NetOne",
          then: (s2) => s2.oneOf(["USD"], "NetOne only supports USD"),
          otherwise: (s2) =>
            s2.when("networkProvider", {
              is: "Telecel",
              then: (s3) =>
                s3.oneOf(
                  ["USD", "ZWG"],
                  "Please select a valid currency for Telecel"
                ),
              otherwise: (s3) =>
                s3.oneOf(["USD"], "Please select a valid currency"),
            }),
        }),
    }),

  voucher: yup.string().required("Please select a voucher amount"),

  customAmount: yup.string().when("voucher", {
    is: "own",
    then: (s) =>
      s
        .required("Please enter an amount")
        .test("digits-only", "Enter numbers only", (value) => {
          if (!value) return true;
          return /^\d+$/.test(value);
        })
        .test("positive", "Enter a positive amount", (value) => {
          if (!value) return true;
          const num = Number(value);
          return num > 0;
        }),
    otherwise: (s) => s.optional(),
  }),
});

// Keep helper in sync with schema/UI
export const getAllowedCurrencies = (networkProvider: string) => {
  switch (networkProvider) {
    case "Econet":
      return ["USD", "ZWG"];
    case "NetOne":
      return ["USD"];
    case "Telecel":
      return ["USD", "ZWG"];
    default:
      return ["USD"];
  }
};
