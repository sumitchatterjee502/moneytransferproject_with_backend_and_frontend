import * as yup from 'yup';

export const schema = yup.object().shape({
  currentPassword: yup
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

  newPassword: yup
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

  confirmPassword: yup
    .string()
    .required('Confirm password is required')
    .oneOf([yup.ref('newPassword')], 'Passwords do not match'),
});
