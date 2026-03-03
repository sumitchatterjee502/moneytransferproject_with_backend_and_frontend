import { sanitizeAlphaNumeric, isOnlyNumeric } from "../../../../Helpers/inputValidatior";
import { OtpVerifyForFogotPassword } from "../../../controller/OtpController";

const forgotPasswordOtp = (req:any, res:any)=>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const { userId, otp } = req.body;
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


        OtpVerifyForFogotPassword(req, res);
        
    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default forgotPasswordOtp