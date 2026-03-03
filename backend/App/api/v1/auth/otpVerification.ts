import {sanitizeAlphaNumeric, isOnlyNumeric} from '../../../../Helpers/inputValidatior'
import {OtpVerificationController} from '../../../controller/OtpController' 

const otpVerification = (req: any, res: any): void => {
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId, otp} = req.body

        if(!userId){
            return res.status(400).json({ error: true, message: 'User id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        if(!otp){
            return res.status(400).json({ error: true, message: 'OTP is required', responseData : [] });
        }

        let otpValidate = isOnlyNumeric(otp);        
        if(!otpValidate){
            return res.status(400).json({ error: true, message:'Enter only number', responseData : [] });
        }

        req.body.userId = userIdValidate.sanitized
        req.body.otp = parseInt(otpValidate.sanitized)
        
        OtpVerificationController(req, res);
        
    } catch (error) {
        console.log(error);
        
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default otpVerification