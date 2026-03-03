import * as yup from "yup"

export const stepFourFormSchema = yup.object().shape({
    transactionId : yup.object().required("")
}) 