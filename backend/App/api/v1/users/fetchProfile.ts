import {sanitizeAlphaNumeric} from '../../../../Helpers/inputValidatior'
import { AesDecryption } from '../../../../Utils/util';
import { FetchProfile } from '../../../controller/UserRegistrationController';

const getUserDetails = (req: any, res:any)=>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId} = req.body;
        if (!userId) {
            return res.status(400).json({ error: true, message: 'User Id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        const userIdData = AesDecryption(userId) as string;
        req.body.userId = userIdData
        
        FetchProfile(req, res);

    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default getUserDetails;