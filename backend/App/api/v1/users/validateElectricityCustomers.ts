import { isOnlyNumeric, sanitizeAlphaNumeric } from "../../../../Helpers/inputValidatior";
import { AesDecryption } from '../../../../Utils/util';
import { CheckMeterValidateController } from "../../../controller/TransactionController";

const validateElectricityCustomer = async(req:any, res:any)=>{

    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId, meterNumber} = req.body;
        if (!userId) {
            return res.status(400).json({ error: true, message: 'User Id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        if(!meterNumber){
            return res.status(400).json({ error: true, message: 'Meter number is required', responseData : [] });
        }

        let meterNumberValidate = isOnlyNumeric(meterNumber);        
        if(!meterNumberValidate){
            return res.status(400).json({ error: true, message:'Enter valid meter number', responseData : [] });
        }

        const userIdData = AesDecryption(userId) as string;
        req.body.userId = userIdData
        req.body.meterNumber = meterNumberValidate.sanitized
        // console.log("meterNumber", meterNumberValidate);
        
        CheckMeterValidateController(req, res)
    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default validateElectricityCustomer