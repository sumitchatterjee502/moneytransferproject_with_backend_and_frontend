
import {validatePassword, sanitizeAndValidateName, validEmail, isOnlyNumeric} from '../../../../Helpers/inputValidatior';
import {UserRegistrationController} from '../../../controller/UserRegistrationController'

const userRegistration = (req: any, res: any): void => {
    try {

        console.log(req.body);
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }
        
        const {firstName, lastName, email, mobile, password, countryCode} = req.body;

        if (!countryCode) {
            return res.status(400).json({ error: true, message: 'country code is required', responseData : [] });
        }

        if (!mobile) {
            return res.status(400).json({ error: true, message: 'Mobile number is required', responseData : [] });
        }
        if (typeof mobile !== 'string' || !mobile.startsWith('0')) {
            return res.status(400).json({ error: true, message: 'Mobile number must start with 0', responseData : [] });
        }

        let isMobileNumberisNumeric = isOnlyNumeric(parseInt(mobile));
        if(!isMobileNumberisNumeric){
            return res.status(400).json({ error: true, message:'Enter a mobile number', responseData : [] });
        }

        if(!firstName){
            return res.status(400).json({ error: true, message: 'First Name is required', responseData : [] });
        }

        let firstNameValidate = sanitizeAndValidateName(firstName);
        
        if(!firstNameValidate){
            return res.status(400).json({ error: true, message:'Enter a valid first name', responseData : [] });
        }

        if(!lastName){
            return res.status(400).json({ error: true, message: 'Last Name is required', responseData : [] });
        }

        let lastNameValidate = sanitizeAndValidateName(lastName);
        
        if(!lastNameValidate){
            return res.status(400).json({ error: true, message:'Enter a valid last name', responseData : [] });
        }


        if(!email){
            return res.status(400).json({ error: true, message: 'Email Id is required', responseData : [] });
        }

        let validEmailAddress = validEmail(email);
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

        //======================== manupulate the original data and replace with sanitize data ===================
        req.body.firstName = firstNameValidate.sanitized
        req.body.lastName = lastNameValidate.sanitized

       UserRegistrationController(req, res);
        
        
    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
    

}

export default userRegistration