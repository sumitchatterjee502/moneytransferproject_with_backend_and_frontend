import * as yup from "yup";

export const schema = yup.object().shape({
  password: yup
    .string()
    .required("Password is required")
    .test(
      "password-strength",
      "Password must include Min 8 chars, with uppercase, lowercase, number.",
      (val) =>
        (val?.length ?? 0) >= 8 &&
        /[A-Z]/.test(val || "") &&
        /[a-z]/.test(val || "") &&
        /\d/.test(val || "") 
    )
    .test(
      "no-spaces",
      "Password must not contain spaces",
      (value) => !/\s/.test(value || "")
    ),

  cnfpassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});
