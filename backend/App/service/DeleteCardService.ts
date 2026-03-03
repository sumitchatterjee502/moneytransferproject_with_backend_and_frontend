import axios from 'axios';
import { insertPaymentGatewayLog } from '../../Helpers/paymentGatewayLogHelper';

const DeleteCardService = async (cardId: string, userId: string): Promise<any> => {
    try {
        
        const payload = {
            "id": cardId,
            "reason": "testing",
            "deletedByUserId": userId,
            "customFields": [
              {
                "name": "",
                "value": ""
              }
            ]
        }

        const headers = {
            'Content-Type': 'application/json',
            'institutionNumber': process.env.INDIGO_INSTITUTION_NUMBER ?? '54144',
            'AuthToken': process.env.INDIGO_API_AUTH_TOKEN ?? '',
            'applicationId': process.env.INDIGO_API_APPLICATION_ID ?? ''
        }

        const response = await axios.post(`${process.env.INDIGO_API_URL}/payments/customer-payment-methods/delete`, payload, { headers });
        await insertPaymentGatewayLog({
            userId: userId,
            transactionRef: cardId,
            transactionStatus: (response.data as any).status,
            username: userId,
            endpoint: `${process.env.INDIGO_API_URL}/payments/customer-payment-methods/delete`,
            requestPayload: { headers, payload },
            responsePayload: response.data as any,
            statusCode: response.status
        });
        return response.data;
    } catch (error) {
        
    }
}

export { DeleteCardService };