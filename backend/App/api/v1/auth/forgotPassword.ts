import { validEmail } from "../../../../Helpers/inputValidatior";
import { ForgetPasswordController } from "../../../controller/LoginController";

const forgetPassword = (req: any, res: any)=>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {emailId} = req.body

        if(!emailId){
            return res.status(400).json({ error: true, message: 'Email Id is required', responseData : [] });
        }

        let validEmailAddress = validEmail(emailId);
        if(!validEmailAddress){
            return res.status(400).json({ error: true, message:'Enter a valid Email Address', responseData : [] });
        }

        ForgetPasswordController(req, res)

    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default forgetPassword;