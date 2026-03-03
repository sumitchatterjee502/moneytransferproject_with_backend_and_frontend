import { response } from '../../../../Helpers/response';
import { FetchTotalTransactionController } from '../../../controller/TransactionController';
import {sanitizeAlphaNumeric} from '../../../../Helpers/inputValidatior'
import { AesDecryption } from '../../../../Utils/util';

const fetchAllTransactionsDetails = (req: any, res: any)=> {
    try {
        const { userId} = req.body;
        if (!userId) {
            response(req,res, [], 'userId is required', 400);
            return
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        const userIdData = AesDecryption(userIdValidate.sanitized) as string;
        req.body.userId = userIdData;
        
        FetchTotalTransactionController(req, res)
    } catch (error) {
        response(req,res, [error], 'Internal server error', 500);
        return
    }
};

export default fetchAllTransactionsDetails;
