import { VerifyResetLink } from "../../../controller/LoginController";
const resetPasswordEmailVerification = (req: any, res: any) =>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {token} = req.body;
        if (!token) {
            return res.status(400).json({ error: true, message: 'User Id is required', responseData : [] });
        }

        VerifyResetLink(req, res)
    } catch (error) {
        
    }
}

export default resetPasswordEmailVerification;