import { Request, Response, RequestHandler } from 'express';
import { zeepayCashPickup, CashPickupParams } from '../../../../Helpers/zeepay';

const zeepayCashPickupTest: RequestHandler = async (req: Request, res: Response) => {
    try {
        const {
            amount,
            send_amount,
            sender_country,
            sending_currency,
            sender_first_name,
            sender_last_name,
            receiver_first_name,
            receiver_last_name,
            receiver_msisdn,
            receiver_country,
            receiver_currency,
            transaction_type,
            ext_id,
            redeem_code
        } = req.body || {};

        const missing: string[] = [];
        const required: Array<keyof CashPickupParams> = [
            'amount',
            'send_amount',
            'sender_country',
            'sending_currency',
            'sender_first_name',
            'sender_last_name',
            'receiver_first_name',
            'receiver_last_name',
            'receiver_msisdn',
            'receiver_country',
            'receiver_currency',
            'transaction_type',
            'ext_id'
        ];

        for (const key of required) {
            if (req.body?.[key] === undefined || req.body?.[key] === null || req.body?.[key] === '') {
                missing.push(key);
            }
        }

        if (missing.length) {
            res.status(400).json({
                error: 'Missing required fields',
                fields: missing
            });
            return;
        }

        const payload: CashPickupParams = {
            amount: Number(amount),
            send_amount: Number(send_amount),
            sender_country,
            sending_currency,
            sender_first_name,
            sender_last_name,
            receiver_first_name,
            receiver_last_name,
            receiver_msisdn,
            receiver_country,
            receiver_currency,
            transaction_type,
            ext_id,
            redeem_code
        };

        try {
            const data = await zeepayCashPickup(payload);
            res.status(200).json({ success: true, data });
            return;
        } catch (err: any) {
            const status = err?.response?.status || 500;
            const data = err?.response?.data || { message: err?.message || 'Unknown error' };
            res.status(status).json({ success: false, error: data });
            return;
        }
    } catch (error) {
        res.status(500).json({ success: false, error: 'Internal server error' });
        return;
    }
}

export default zeepayCashPickupTest;


