import { sanitizeAlphaNumeric } from "../../../../Helpers/inputValidatior";
import { FetchTransactionHistory } from "../../../controller/TransactionController";

const fetchTransaction = (req:any, res:any) =>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {transactionRef} = req.body
        if (!transactionRef) {
            return res.status(400).json({ error: true, message: 'Transaction Id is required', responseData : [] });
        }

        let transactionRefValidate = sanitizeAlphaNumeric(transactionRef);
        if(!transactionRefValidate){
            return res.status(400).json({ error: true, message:'Enter a valid transaction', responseData : [] });
        }
        req.body.transactionRef = transactionRefValidate.sanitized
        FetchTransactionHistory(req, res);

    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default fetchTransaction