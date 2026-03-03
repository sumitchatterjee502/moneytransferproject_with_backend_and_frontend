import { sanitizeAlphaNumeric, validatePassword } from "../../../../Helpers/inputValidatior";
import { AesDecryption } from "../../../../Utils/util";
import { ChangePasswordController } from "../../../controller/LoginController";

const changePassword = (req:any, res:any)=>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId, password, newPassword} = req.body;
        if(!userId){
            return res.status(400).json({ error: true, message: 'User id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        if(!password){
            return res.status(400).json({ error: true, message: 'Password is required', responseData : [] });
        }

        var strongPasswordCheck = validatePassword(password);
        if(!strongPasswordCheck){
            return res.status(400).json({ error: true, message:'Password must include letters, numbers, and special characters', responseData : [] });
        }

        if(!newPassword){
            return res.status(400).json({ error: true, message: 'New Password is required', responseData : [] });
        }

        var strongNewPasswordCheck = validatePassword(newPassword);
        if(!strongNewPasswordCheck){
            return res.status(400).json({ error: true, message:'New Password must include letters, numbers, and special characters', responseData : [] });
        }

        const userIdData = AesDecryption(userId) as string;
        req.body.userId = userIdData

        ChangePasswordController(req, res);
        
    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default changePassword