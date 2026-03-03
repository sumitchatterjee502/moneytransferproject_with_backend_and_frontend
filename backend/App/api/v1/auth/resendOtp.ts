import { ResendOtpController } from '../../../controller/OtpController';
import {sanitizeAlphaNumeric} from '../../../../Helpers/inputValidatior'

const resendOtp = (req: any, res: any) => {
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId} = req.body

        if(!userId){
            return res.status(400).json({ error: true, message: 'User id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        ResendOtpController(req, res);

    } catch (error) {
        console.error('Error in resending OTP:', error);
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default resendOtp;