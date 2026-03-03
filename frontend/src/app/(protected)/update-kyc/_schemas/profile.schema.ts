import * as yup from "yup";

export const schema = yup.object().shape({
  firstname: yup
    .string()
    .required("First name is required")
    .matches(/^[A-Za-z]+$/, "First name must contain only letters"),
  lastname: yup
    .string()
    .required("Last name is required")
    .matches(/^[A-Za-z]+$/, "Last name must contain only letters"),
  dob: yup
    .string()
    .required("Date of birth is required")
    .matches(
      /^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
      "Date of birth must be a valid date in YYYY-MM-DD format"
    ),
  email: yup.string().email("Invalid email").required("Email is required"),
  mobile: yup
    .string()
    .required("Phone number is required")
    .matches(/^0\d+$/, "Phone number must start with 0 and contain only numbers"),
  addressone: yup
    .string()
    .required("Address Line 1 is required")
    .matches(/^[A-Za-z0-9,\- ]+$/, "Address Line 1 can only contain letters, numbers, commas, hyphens, and spaces"),
  addresstwo: yup.string(), // Optional
  city: yup
    .string()
    .required("City is required")
    .matches(/^[A-Za-z]+$/, "City must contain only letters"),
  country: yup
    .string()
    .required("Country is required")
    .matches(/^[A-Za-z ]+$/, "Country must contain only letters and spaces"),
  postalcode: yup
    .string()
    .required("Postal code is required")
    .matches(/^[A-Za-z0-9 ]+$/, "Postal code must be alphanumeric and can include spaces"),
});