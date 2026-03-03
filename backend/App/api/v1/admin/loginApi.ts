import { validEmail, validatePassword } from "../../../../Helpers/inputValidatior";
import { AdminLoginController } from "../../../controller/admin/loginController";

const adminLoginApi = async (req: any, res: any): Promise<void> => {
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData: [] });
        }

        const { emailId, password } = req.body;

        if (!emailId) {
            return res.status(400).json({ error: true, message: 'Email id is required', responseData: [] });
        }

        if (!validEmail(emailId)) {
            return res.status(400).json({ error: true, message: 'Enter a valid Email Address', responseData: [] });
        }

        if (!password) {
            return res.status(400).json({ error: true, message: 'Password is required', responseData: [] });
        }

        if (!validatePassword(password)) {
            return res.status(400).json({ error: true, message: 'Password must include letters, numbers, and special characters', responseData: [] });
        }

        await AdminLoginController(req, res);

    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData: [] });
    }
}

export default adminLoginApi;
