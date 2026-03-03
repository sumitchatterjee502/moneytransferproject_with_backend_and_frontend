import * as yup from "yup";

export const schema = yup.object().shape({
  fname: yup
    .string()
    .required("First name is required")
    .matches(/^[A-Za-z]+$/, "First name must contain only letters"),

  lname: yup
    .string()
    .required("Last name is required")
    .matches(/^[A-Za-z]+$/, "Last name must contain only letters"),

  email: yup
    .string()
    .required("Email address is required")
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      "Enter a valid email address"
    ),
  mobile: yup
    .string()
    .required("Mobile number is required")
    .matches(/^0\d{9,14}$/, "Enter a valid phone number starting with 0"),

  password: yup
    .string()
    .required("Password is required")
    .test(
      "password-strength",
      "Password must include Min 8 chars, with uppercase, lowercase, number and special character.",
      (val) =>
        (val?.length ?? 0) >= 8 &&
        /[A-Z]/.test(val || "") &&
        /[a-z]/.test(val || "") &&
        /\d/.test(val || "") &&
        /[^A-Za-z0-9]/.test(val || "")
    )
    .test(
      "no-spaces",
      "Password must not contain spaces",
      (value) => !/\s/.test(value || "")
    ),

  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});
