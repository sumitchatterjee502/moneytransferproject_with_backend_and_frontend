import axios from 'axios';
import {response} from '../../Helpers/response';
import { insertPaymentGatewayLog } from '../../Helpers/paymentGatewayLogHelper';

export const CustomerPaymentMethodsAdd = async (payloadData: any, userId: string, req: any, res: any): Promise<any> => {
    try {
        const payload = {
            "merchantId": process.env.INDIGO_API_MERCHANT_ID ?? '118990',
            "paymentMethodTypeId": 5,
            "customerId": payloadData.customerId,
            "paymentMethodName": "Card",
            "paymentMethodDescription": "User add their own cards",
            "paymentMethodTypeFieldsDetail": [
                {
                  "name": "address1",
                  "value": payloadData.addressone
                },
                {
                  "name": "card_number",
                  "value": payloadData.cardNumber
                },
                {
                  "name": "city",
                  "value": payloadData.city
                },
                {
                  "name": "country",
                  "value": payloadData.country
                },
                {
                  "name": "cvv",
                  "value": payloadData.cvv
                },
                {
                  "name": "expiration_month",
                  "value": payloadData.expiryMonth
                },
                {
                  "name": "expiration_year",
                  "value": payloadData.expiryYear
                },
                {
                  "name": "zip_code",
                  "value": payloadData.postalcode
                },{
                "name": "card_holder",
                "value" : payloadData.cardHolder
              },{
                "name" : "customer_email",
                "value" : payloadData.email
              },{
                "name" : "save_card",
                "value" : "yes"
              }
          
            ],
            "addedByUser": payloadData.addedByUser,
            "customFields": [
              {
                "name": "card_holder",
                "value" : payloadData.cardHolder
              }
            ],
            "usageContext": "ONLINE_PURCHASE"
        }

        const headers = {
            'Content-Type': 'application/json',
            'institutionNumber': process.env.INDIGO_INSTITUTION_NUMBER ?? '54144',
            'AuthToken': process.env.INDIGO_API_AUTH_TOKEN ?? '',
            'applicationId': process.env.INDIGO_API_APPLICATION_ID ?? ''
        }
        const axiosResponse = await axios.post(`${process.env.INDIGO_API_URL}/payments/customer-payment-methods/add`, payload, { headers });
        if (axiosResponse.status !== 200) {
            return response(req as any, res as any, [(axiosResponse.data as any)?.message], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        await insertPaymentGatewayLog({
            userId: userId,
            transactionRef: payloadData.transactionRef,
            transactionStatus: (axiosResponse.data as any).status,
            username: payloadData.addedByUser,
            endpoint: `${process.env.INDIGO_API_URL}/payments/customer-payment-methods/add`,
            requestPayload: { headers, payload },
            responsePayload: axiosResponse.data,
            statusCode: axiosResponse.status
        });
        return axiosResponse;
    } catch (error) {
        return response(req as any, res as any, [error as any], 'Transaction could not be completed at this time, please contact Customer Support ', 500);
    }
}