import * as yup from "yup";

export const schema = yup.object().shape({
  fname: yup
    .string()
    .required("First name is required")
    .min(2, "First name must be at least 2 characters"),

  lname: yup
    .string()
    .required("Last name is required")
    .min(2, "Last name must be at least 2 characters"),

  email: yup
    .string()
    .required("Email is required")
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      "Please enter a valid email address"
    ),

  mobile: yup
    .string()
    .required("Mobile number is required")
    .matches(/^\d{7,15}$/, "Please enter a valid mobile number"),

  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters")
    .test(
      "has-letter",
      "Password must contain at least one letter",
      (value) => /[A-Za-z]/.test(value || "")
    )
    .test(
      "has-number",
      "Password must contain at least one number",
      (value) => /\d/.test(value || "")
    )
    .test(
      "has-special",
      "Password must contain at least one special character",
      (value) => /[@$!%*#?&^]/.test(value || "")
    )
    .test(
      "no-spaces",
      "Password must not contain spaces",
      (value) => !/\s/.test(value || "")
    ),

  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords must match"),
});