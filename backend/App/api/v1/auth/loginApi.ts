import { validatePassword, validEmail } from "../../../../Helpers/inputValidatior";
import {LoginController} from "../../../controller/LoginController";

const loginApi = (req: any, res: any): void =>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {emailId, password} = req.body;
        if (!emailId) {
            return res.status(400).json({ error: true, message: 'Email id is required', responseData : [] });
        }

        let validEmailAddress = validEmail(emailId);
        if(!validEmailAddress){
            return res.status(400).json({ error: true, message:'Enter a valid Email Address', responseData : [] });
        }

        if(!password){
            return res.status(400).json({ error: true, message: 'Password is required', responseData : [] });
        }

        var strongPasswordCheck = validatePassword(password);
        if(!strongPasswordCheck){
            return res.status(400).json({ error: true, message:'Password must include letters, numbers, and special characters', responseData : [] });
        }
        console.log('req.body', req.body);
        LoginController(req, res)
        //console.log("req",req.socket.server);
        //console.log("req2",req.headers);
        
        
    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default loginApi