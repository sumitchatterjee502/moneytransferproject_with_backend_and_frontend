import { AesDecryption } from '../../../../Utils/util';
import { response } from '../../../../Helpers/response';
import {sanitizeAlphaNumeric, isOnlyNumeric, validateAmount, sanitizeAndValidateName} from '../../../../Helpers/inputValidatior'
import { TransactionController } from '../../../controller/TransactionController';

const createAirtimeTransaction = (req: any, res: any)=>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId, mno, currency, mobile, countryCode, amount} = req.body;
        if (!userId) {
            return res.status(400).json({ error: true, message: 'User Id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        if (!mobile) {
            return res.status(400).json({ error: true, message: 'Mobile number is required', responseData : [] });
        }
        if (typeof mobile !== 'string' || !mobile.startsWith('0')) {
            return res.status(400).json({ error: true, message: 'Mobile number must start with 0', responseData : [] });
        }

        let isMobileNumberisNumeric = isOnlyNumeric(parseInt(mobile));
        if(!isMobileNumberisNumeric){
            return res.status(400).json({ error: true, message:'Enter a mobile number', responseData : [] });
        }

        if (!amount) {
            return res.status(400).json({ error: true, message: 'Amount is required', responseData : [] });
        }

        let amountValidate = validateAmount(amount);
        if(!amountValidate){
            return res.status(400).json({ error: true, message:'Enter a valid amount', responseData : [] });
        }

        if (!mno) {
            return res.status(400).json({ error: true, message: 'MNO is required', responseData : [] });
        }

        let mnoValidate = sanitizeAndValidateName(mno);
        if(!mnoValidate){
            return res.status(400).json({ error: true, message:'Enter a valid MNO', responseData : [] });
        }

        if (!currency) {
            return res.status(400).json({ error: true, message: 'Currency is required', responseData : [] });
        }

        let currencyValidate = sanitizeAndValidateName(currency);
        if(!currencyValidate){
            return res.status(400).json({ error: true, message:'Enter a valid Currency', responseData : [] });
        }

        const userIdData = AesDecryption(userId) as string;
        req.body.userId = userIdData
        req.body.mno = mnoValidate.sanitized
        req.body.currency = currencyValidate.sanitized
        //console.log(req.body);
        TransactionController(req, res)
    } catch (error) {
        return response(req,res, [error], 'Internal server error', 500)
    }
}

export default createAirtimeTransaction
