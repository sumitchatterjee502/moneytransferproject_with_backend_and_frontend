import { axiosBase2 } from "../../Helpers/axios"
import { response } from "../../Helpers/response"
import FullfilmentLog from "../model/FullfilmentLog";

interface AirtimePayload {
    agentReference?: string;
    productId?: number;
    mobile?: string;
    amount?: number;
}

const HotReachergeLoginService = async () => {
    try {
        const accessCodeData = process.env.HOT_REACHERGE_ACCESS_CODE;
        //const accessPassword = process.env.HOT_REACHERGE_PASSWORD;
        const accessPassword = "qF2PpgQdv83hm@U";

        const payload = {
            accessCode: accessCodeData,
            password: accessPassword
        };

        // Note: API expects payload as the body, not {payload: ...}
        const loginDataResponse = await axiosBase2.post('identity/login', payload);

        return loginDataResponse.data;
    } catch (error: any) {
        throw error;
    }
};

const HotReachergeCheckCustomerActive = async (productId: number, mobile: string) => {
    try {
        // Example: just call login and return result
        const loginTokenData = await HotReachergeLoginService();
        // Fix: Ensure loginTokenData is typed and check for token property safely
        if (loginTokenData && typeof loginTokenData === 'object' && 'token' in loginTokenData) {
            // @ts-ignore
            const bearerToken = loginTokenData.token;
            try {
                const queryCustomer = await axiosBase2.get(
                    `query/customer/${productId}/${mobile}`,
                    {
                        headers: {
                            Authorization: `Bearer ${bearerToken}`
                        }
                    }
                );
                //console.log(queryCustomer);
                return {
                    error: false,
                    responseData: queryCustomer.data
                };
            } catch (error: any) {
                //console.error('Error querying customers:', error?.response?.data || error.message || error);
                let dynamicErrorMessage = '';
                const errorsObj = error?.response?.data?.errors;
                if (errorsObj && typeof errorsObj === 'object') {
                    // Collect all error messages from the errors object
                    dynamicErrorMessage = Object.values(errorsObj)
                        .flat()
                        .join(' | ');
                }
                return {
                    error: true,
                    message: dynamicErrorMessage || error?.response?.data?.message || error.message || 'Failed to query customer',
                    responseData: error?.response?.data || null
                };
            }
        }
        return null;
    } catch (error: any) {
        console.log("test2");
        throw error;
    }
};

const AirtimeProductReacherge = async (payload: object, userId: string, transactionType: number) => {
    try {
        const loginTokenData = await HotReachergeLoginService();
        // Fix: Ensure loginTokenData is typed and check for token property safely
        if (loginTokenData && typeof loginTokenData === 'object' && 'token' in loginTokenData) {
            // @ts-ignore
            const bearerToken = loginTokenData.token;
            console.log("payload", payload);
            let agentReference = (payload as any).agentReference || '';
            let transactionType = "1";
            let productIdData = (payload as any).productId;

            if (productIdData === 41 || productIdData == 24) {
            } else {
                transactionType = "2";
            }
            try {
                const queryCustomer = await axiosBase2.post(
                    `products/recharge`,
                    payload,
                    {
                        headers: {
                            Authorization: `Bearer ${bearerToken}`
                        }
                    }
                );
                console.log('queryCustomer', queryCustomer.data);

                // Log fulfillment

                await FullfilmentLog.create({
                    txnno: agentReference || '',
                    txntype: transactionType,
                    userid: String(userId || ""),
                    request_payload: JSON.stringify(payload),
                    endpoint: "products/recharge",
                    response_payload: JSON.stringify(queryCustomer.data),
                    status_code: queryCustomer?.status || 200,
                    fullfilment_partner_name: "Hot Recharge from API"
                });

                return {
                    error: false,
                    responseData: queryCustomer.data
                };
            } catch (error: any) {


                console.error('Error querying customer:', error?.response?.data || error.message || error);

                // Check for the specific validation error structure
                const errorData = error?.response?.data;
                let dynamicErrorMessage = '';

                // If the error matches the specific validation error structure, use it as the message
                if (
                    errorData &&
                    errorData.errors &&
                    typeof errorData.errors === 'object'
                ) {
                    // Use the whole errorData object as the message
                    dynamicErrorMessage = JSON.stringify(errorData?.Message);
                } else {
                    // Otherwise, collect all error messages from the errors object if present
                    const errorsObj = errorData?.errors;
                    if (errorsObj && typeof errorsObj === 'object') {
                        dynamicErrorMessage = Object.values(errorsObj)
                            .flat()
                            .join(' | ');
                    }
                }

                console.log("dynamicErrorMessage", dynamicErrorMessage);

                await FullfilmentLog.create({
                    txnno: agentReference,
                    txntype: transactionType,
                    userid: String(userId || ""),
                    request_payload: JSON.stringify(payload),
                    endpoint: "products/recharge",
                    response_payload: JSON.stringify(error),
                    status_code: error?.response?.status || 500,
                    fullfilment_partner_name: "Hot Recharge from error"
                });

                return {
                    error: true,
                    message: dynamicErrorMessage || errorData?.Message || error.message || 'Failed to query customer',
                    responseData: errorData || null
                };
            }
        }
        return null
    } catch (error) {
        throw error;
    }
}

export {
    HotReachergeCheckCustomerActive,
    HotReachergeLoginService,
    AirtimeProductReacherge
}