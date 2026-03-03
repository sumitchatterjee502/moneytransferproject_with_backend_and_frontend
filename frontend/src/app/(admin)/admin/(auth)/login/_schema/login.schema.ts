import * as yup from "yup"
import { InferType } from "yup";

export const schema = yup.object().shape({
    email: yup.string().required("Emial is required").matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      "Please enter a valid email address"
    ),
    password: yup.string().required("Password is required")
    .min(8, "Password must be at least 8 characters long")
    .matches(/[A-Z]/, "At least one uppercase letter")
    .matches(/[a-z]/, "At least one lowercase letter")
    .matches(/[0-9]/, "At least one number")
    // .matches(/[@$!%*?&#_=]/, "At least one special character")

  // authenticationType: yup.string().required("Type is required")
})

type LoginFormInputs = InferType<typeof schema>;