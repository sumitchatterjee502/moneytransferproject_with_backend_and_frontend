import * as yup from "yup"

export const stepTwoFormSchema = yup.object().shape(
    {
        // amount: yup.string().required(),
        firstName: yup.string().required("First Name is required"),
        lastName: yup.string().required("Second Name is required"),
        mobile: yup.string().required("Mobile number is required"),
        city: yup.string().required("You have to choose the city"),
        purpose:yup.string().required("Purpose is required"),
        amount: yup.string().nullable(), 
    }
)

export type stepTwoFormValues = yup.InferType<typeof stepTwoFormSchema>