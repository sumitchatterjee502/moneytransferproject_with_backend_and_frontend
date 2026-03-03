import {sanitizeAlphaNumeric, sanitizeAndValidateName, isOnlyNumeric, validEmail, validateDOB, stripHtmlTags} from '../../../../Helpers/inputValidatior'
import { AesDecryption } from '../../../../Utils/util';
import { ProfileManagement } from '../../../controller/UserRegistrationController';


const updateProfile = (req: any, res: any) =>{
    try {
        if (!req.body) {
            return res.status(400).json({ error: true, message: 'Request body is required', responseData : [] });
        }

        const {userId, emailId, dob, mobile, addressone, addresstwo, city, postalCode, country} = req.body;
        if (!userId) {
            return res.status(400).json({ error: true, message: 'User Id is required', responseData : [] });
        }

        let userIdValidate = sanitizeAlphaNumeric(userId);
        if(!userIdValidate){
            return res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        //====================email id =================
        if(!emailId){
            return res.status(400).json({ error: true, message: 'Email Id is required', responseData : [] });
        }

        let validEmailAddress = validEmail(emailId);
        if(!validEmailAddress){
            return res.status(400).json({ error: true, message:'Enter a valid Email Address', responseData : [] });
        }

        //====================email id =================
        if(!dob){
            return res.status(400).json({ error: true, message: 'DOB Id is required', responseData : [] });
        }

        let validDob = validateDOB(dob);
        if(!validDob){
            return res.status(400).json({ error: true, message:'Enter a valid DOB', responseData : [] });
        }
        
        //====================POSTAL CODE =================
        if(!postalCode){
            return res.status(400).json({ error: true, message: 'Postal code is required', responseData : [] });
        }

        let postalCodeValidate = isOnlyNumeric(parseInt(postalCode));
        if(!postalCodeValidate.valid){
            return res.status(400).json({ error: true, message:'Enter a valid postal code', responseData : [] });
        }
        console.log('updateProfile: postalCodeValidate', postalCodeValidate);
        //====================CITY =================
        if(!city){
            return res.status(400).json({ error: true, message: 'City Name is required', responseData : [] });
        }

        let cityValidate = sanitizeAndValidateName(city);
        if(!cityValidate){
            return res.status(400).json({ error: true, message:'Enter a valid city name', responseData : [] });
        }

        //====================COUNTRY =================
        if(!country){
            return res.status(400).json({ error: true, message: 'Country Name is required', responseData : [] });
        }

        let countryValidate = sanitizeAndValidateName(country);
        if(!countryValidate){
            return res.status(400).json({ error: true, message:'Enter a valid country name', responseData : [] });
        }

        const userIdData = AesDecryption(userIdValidate.sanitized) as string;

        req.body.userId = userIdData;
        req.body.country = countryValidate.sanitized;
        req.body.city = cityValidate.sanitized;
        req.body.postalCode = parseInt(postalCodeValidate.sanitized)
        req.body.addressone = stripHtmlTags(addressone);
        req.body.addresstwo = stripHtmlTags(addresstwo);

        ProfileManagement(req, res);        

    } catch (error) {
        return res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }
}

export default updateProfile