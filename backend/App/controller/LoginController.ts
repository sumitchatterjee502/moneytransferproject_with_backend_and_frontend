import { Op } from 'sequelize';
import UserLoginModel from "../model/UserLoginModel";
import { PasswordHash, PasswordVerify, AesEncryption, AesDecryption, blacklistedTokens } from "../../Utils/util";
import jwt from 'jsonwebtoken';
import UserRegistration from "../model/UserRegistration";
import { createOrGetOTP } from "./UserRegistrationController";
import EmailOtpConfig from "../model/EmailOtpConfig";
import { sendOTPEmail } from '../../Helpers/sendEmail';
import { forgetPasswordOtpTemplate } from '../../config/Maildetails';
import ResetPasswordOtpConfig from '../model/ResetPasswordOtpConfig';
import FileUploadModel from '../model/FileUploadModel';
import { response } from '../../Helpers/response';

/**
 * LoginController - Handles user authentication and login functionality
*/

const LoginController = async (req: any, res: any) => {
    try {
        const { emailId, password } = req.body;
        const responseData: any[] = [];
        const login = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { email: emailId, isemailverified: 1, usertype: "USER"},
                attributes: ['id', 'username', 'firstname','mobile','countryCode', ['userId', 'user_ref'], 'usertype', 'isuseractive','profile_complete_status']
            }],
            attributes: ['userId', 'email', 'passwordhash']
        });

        if (!login || login === null) {
            return response(req,res, responseData, 'User not found || inactive', 401)
        }
        
        const passwordhash = login?.get('passwordhash');
        const userId = login?.get('userId');
        const userData = login?.get('user');
        const mobile = userData? (userData as any).get('mobile'): '';
        const countryCode = userData? (userData as any).get('countryCode') : '';
        const firstname = userData? (userData as any).get('firstname'): ''
        const user_ref = userData ? (userData as any).get('user_ref') : undefined;
        const usertype = userData ? (userData as any).get('usertype') : '';
        const isuseractive = userData ? (userData as any).get('isuseractive') : '';

        if(isuseractive == 0){
            return response(req,res, responseData, 'Your account has been locked. Please contact customer care', 401)
        }
                
        const isPwdValid = await PasswordVerify(password, passwordhash);

        if (!isPwdValid) {
            return response(req,res, responseData, 'Invalid email or password. Please check your credentials and try again.', 401)
        }

        let EncryptedUserId = AesEncryption(user_ref);
        const payload = { userId : EncryptedUserId, emailId };
        const token = jwt.sign(payload, process.env.JWT_SECRET_KEY || 'default-secret', { expiresIn: '30m' });

        await UserLoginModel.update(
            { authToken: token, clientIp: req.ip },
            { where: { userId : userId } }
        );

        const profileImage = await FileUploadModel.findOne({
            where : {userId: user_ref}
        })
        const filePath = profileImage && typeof profileImage.get === 'function' && profileImage.get('filePath')
        ? `${req.protocol}://${req.get('host')}/${String(profileImage.get('filePath')).replace(/\\/g, '/')}`
        : null;

        return response(req,res, [{ 
            token,  
            userId : EncryptedUserId, 
            countryCode:countryCode, 
            mobile: mobile, 
            name:firstname, 
            filePath,
            usertype,
            profile_complete_status: userData ? (userData as any).get('profile_complete_status') : 0
        }], 'Login successfull', 200)

    } catch (error) {
        console.error("Login API Error:", error); 
        return response(req,res, [error], 'Internal server error', 500)
    }
}

const ChangePasswordController = async (req: any, res: any) => {
    try {
        const { userId, password, newPassword } = req.body;

        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { userId: userId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username', ['userId', 'user_ref']]
            }],
            attributes: ['userId', 'email', 'passwordhash']
        });

        if (!user ||  user === null) {
            return response(req,res, [], 'Email id not registered || inactive', 401)
        }

        const emailId = user?.get('email');
        const userData = user?.get('user');
        const loginUserId = userData ? (userData as any).get('id') : undefined;
        
        const passwordhashData = user?.get('passwordhash')
        console.log('passwordhashData', passwordhashData);
        console.log('password', password);
        const isOldPasswordMatched = await PasswordVerify(password, passwordhashData)

        if(!isOldPasswordMatched){
            console.log('isOldPasswordMatched', isOldPasswordMatched);
            return response(req,res, [], 'Old password is incorrect please try again', 402)
        }

        const hashPwd = await PasswordHash(newPassword);           

        await UserLoginModel.update(
            { passwordhash: hashPwd },
            { where: { email: emailId, userId: loginUserId } }
        );

        return response(req,res, [], 'Password changed successfully', 200)

    } catch (error) {
        return response(req,res, [], 'Internal server error', 500)
    }
}

const ForgetPasswordController = async (req: any, res: any) => {
    try {

        const {emailId} = req.body

        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { email: emailId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username', "userId", 'firstname']
            }],
            attributes: ['userId', 'email', 'passwordhash']
        });
        
        const userData = user?.get('user');
        const loginUserId = userData ? (userData as any)?.get('userId') : undefined;
        const firstName = userData ? (userData as any)?.get('firstname') : undefined;
        //return res.status(401).json({loginUserId})
        if (!user || user === null) {
            return response(req,res, [], 'Email id not registered || inactive', 401)
        }
        
        const getUserId: number = user?.get('userId') as number;
        // Calculate 5 minutes ago timestamp
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        // Check for existing valid OTP within 5 minutes
        const existingOtp = await ResetPasswordOtpConfig.findOne({
            where: {
                userid: getUserId,
                status: 0, // Unused OTP
                createdAt: { [Op.gte]: fiveMinutesAgo }
            },
            attributes:['otp'],
            order: [['createdAt', 'DESC']]
        });
        //return res.status(401).json({user})
        const createOrGetOTPData = await createOrGetOTP(getUserId)
        // Store OTP in database if not already present
        if (!existingOtp || existingOtp === null) {

            await ResetPasswordOtpConfig.create({
                userid: getUserId,
                otp: createOrGetOTPData,
                status: 0
            });
        }
        // If existingOtp exists, send the existing OTP; otherwise, send createOrGetOTPData
        const otpToSend = existingOtp ? existingOtp.get('otp') : createOrGetOTPData;
        // Calculate the expiration timestamp (current time + 5 minutes)
        const fiveMinutesInMs = 5 * 60 * 1000;
        const expirationTimestamp = Date.now() + fiveMinutesInMs;

        // Create the payload string including the user ID, OTP, and timestamp
        const dataToEncrypt = `${loginUserId}||${otpToSend}||${expirationTimestamp}`;

        
        const encryptedData = AesEncryption(dataToEncrypt)
        // Convert to Base64
        const base64EncodedData = Buffer.from(encryptedData).toString('base64');
        // Prepare email template
        const customizedEmail = {
            mailSubject: forgetPasswordOtpTemplate.mailSubject,
            mailBody: forgetPasswordOtpTemplate.mailBody
            .replace('[VAR_OTP]', String(otpToSend))
            .replace('[Customer_First_Name]', String(firstName))
        };
        // Send OTP email and handle response
        const resp = await sendOTPEmail(emailId, customizedEmail);

        if (!resp || resp === null) {
            return response(req,res, [{ userId: loginUserId }], 'Email sending failed', 201)
        } else {
            return response(req,res, [{ userId: loginUserId }], 'A password reset code has been sent to your email', 200)
        }
       

    } catch (error) {
        return response(req,res, [error], 'Internal server error', 500)
    }
}

const VerifyResetLink = async(req: any, res: any) =>{
    // The token received from the user
    //const receivedToken = '...the base64EncodedToken from the user...';
    const {token} = req.body

    try {
        // 1. Base64 Decode
        const encryptedData = Buffer.from(token, 'base64').toString('ascii');

        // 2. AES Decrypt
        const decryptedPayload = AesDecryption(encryptedData); // Assumes you have a decrypt function

        // 3. Split the payload to get the parts
        const [userId, otp, expirationTimestampStr] = decryptedPayload.split('||');
        const expirationTimestamp = Number(expirationTimestampStr);

        // 4. Check for expiration
        if (Date.now() > expirationTimestamp) {
            // The token has expired
            return response(req,res, [], 'This token has expired.', 201)
        }
        
        const payload = {
            userId : userId,
            otp : otp
        }
        // 5. If not expired, proceed with your logic
        return response(req,res, [payload], 'This token is verified.', 200)
        // ... continue to verify the OTP against the user ID ...

    } catch (error) {
        console.error("Invalid token or decryption failed.", error);
        // Handle invalid token format or decryption error
        return response(req,res, [error], 'Internal server error', 500)
    }
}

const LogoutController = async(req:any, res:any)=>{
    try {
        const {userId} = req.body
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { userId: userId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username', 'usertype','firstname','mobile','countryCode', ['userId', 'user_ref']]
            }],
            attributes: ['userId', 'email', 'passwordhash', 'authToken'],

        });

        
        if (!user || user === null) {
            return response(req,res, [], 'User not found || inactive', 401)
        }
        const token = user ? (user as any) ?.get('authToken') : '';
        const userData = user?.get('user');
        const loginUserId = userData ? (userData as any).get('id') : '';
        blacklistedTokens.add(token);

        await UserLoginModel.update(
            { authToken: null, clientIp: null },
            { where: { userId : loginUserId } }
        );
   
        return response(req,res, [], 'User logout successfull', 200)
    } catch (error) {
        return response(req,res, [error], 'Internal server error', 500)
    }
}

export {
    LoginController,
    ChangePasswordController,
    ForgetPasswordController,
    VerifyResetLink,
    LogoutController
}