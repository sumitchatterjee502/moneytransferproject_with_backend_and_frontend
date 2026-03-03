import { Op } from 'sequelize';
import UserRegistration from '../model/UserRegistration';
import EmailOtpConfig from '../model/EmailOtpConfig';
import {sendOTPEmail} from '../../Helpers/sendEmail'; // Email Helper
import { welcomeCustomer, forgetPasswordOtpTemplate, emailVerifyTemplate } from '../../config/Maildetails'; // Email Template
import {AesEncryption, generateOTP} from '../../Utils/util'; // OTP Helper
import UserLoginModel from '../model/UserLoginModel';
import ResetPasswordOtpConfig from '../model/ResetPasswordOtpConfig';
import { PasswordHash } from "../../Utils/util";
import { response } from '../../Helpers/response';

/**
 * OTP Verification Controller
 * 
 */
 
const OtpVerificationController = async (req: any, res: any)=>{
    try {
        const {userId, otp} = req.body;
        
        // First check if user is currently blocked
        const userData = await UserRegistration.findOne({
            where: { userId: userId }
        });
                
        if (!userData) {
            return res.status(401).json({
                error: true,
                message: 'User not found',
                responseData : []
            });
        }

        const userIdData = userData?.get('id') as number;
        const firstName = userData?.get('firstname') as string;
        const email = userData?.get('email') as string;
        
        // If user is blocked, check if 5 minutes have passed since the last failed attempt
        if (userData.get('isuseractive') === 0) {
            const lastFailedAttempt = await EmailOtpConfig.findOne({
                where: {
                    userid: userIdData,
                    status: 2
                },
                order: [['createdAt', 'DESC']]
            });

            if (lastFailedAttempt) {
                const lastAttemptTime = new Date(lastFailedAttempt.get('createdAt') as string);
                const currentTime = new Date();
                const timeDifference = currentTime.getTime() - lastAttemptTime.getTime();
                const fiveMinutesInMs = 5 * 60 * 1000;

                if (timeDifference < fiveMinutesInMs) {
                    const remainingTime = Math.ceil((fiveMinutesInMs - timeDifference) / 60000);
                    return response(req,res, [], `Account is temporarily blocked. Please try again in ${remainingTime} minutes.`, 400)
                } else {
                    // Unblock user after 5 minutes
                    await UserRegistration.update(
                        { isuseractive: 1 },
                        { where: { userId: userId } }
                    );

                    await UserLoginModel.update(
                        {isloginactive : 1},
                        { where: { userId: userIdData } }
                    )
                }
            }
        }

        const otpData = await EmailOtpConfig.findOne({
            where: {
                userid: userIdData,
                otp: otp,
                status: 0
            }
        });

        if(otpData){
            // Check if OTP has expired (5 minutes = 300000 milliseconds)
            const otpCreatedAt = new Date(otpData.get('createdAt') as string);
            const currentTime = new Date();
            const timeDifference = currentTime.getTime() - otpCreatedAt.getTime();
            const fiveMinutesInMs = 5 * 60 * 1000; // 5 minutes in milliseconds

            if(timeDifference > fiveMinutesInMs){
                return response(req,res, [], `OTP has expired. Please request a new OTP.`, 201)
            }

            // Update OTP status to used (1)
            await EmailOtpConfig.update(
                { status: 1 },
                { where: { id: otpData.get('id') } }
            );

            // Update user isemailverified to 1
            await UserRegistration.update(
                { isemailverified: 1 },
                { where: { userId: userId } }
            );

            await UserLoginModel.update(
                {isloginactive : 1},
                { where: { userId: userIdData } }
            )
            //firstName
            const welcomeUser = {
                mailSubject: welcomeCustomer.mailSubject,
                mailBody: welcomeCustomer.mailBody.replace('[Customer_First_Name]', firstName)
            }
            await sendOTPEmail(email, welcomeUser);

            return response(req,res, [], `OTP verified successfully`, 200)

        } else {
            const verifiedOtpData = await EmailOtpConfig.findOne({
                where: {
                    userid: userIdData,
                    otp: otp,
                    status: 1
                }
            });

            if(verifiedOtpData){
                return response(req,res, [], `OTP already verified`, 200)
            }else{
                // Count failed OTP attempts for this user in the last 5 minutes
                const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
                const failedAttempts = await EmailOtpConfig.count({
                    where: {
                        userid: userIdData,
                        status: 2, // Assuming status 2 means failed attempt
                        createdAt: {
                            [Op.gte]: fiveMinutesAgo
                        }
                    }
                });
                
                // Record this failed attempt
                await EmailOtpConfig.create({
                    userid: userIdData,
                    otp: otp,
                    status: 2 // Mark as failed attempt
                });

                const remainingAttempts = 3 - (failedAttempts + 1);

                if (remainingAttempts <= 0) {
                    // Block the user after 3 consecutive failed attempts
                    await UserRegistration.update(
                        { 
                            isuseractive: 0,
                            isemailverified: 0 
                        },
                        { where: { userId: userId } }
                    );

                    return response(req,res, [], `You've reached the resend limit. Try again later`, 201)
                    
                } else {
                    return response(req,res, [], `Invalid OTP. ${remainingAttempts} attempts remaining before account is blocked.`, 201)
                }
            }
        }
    } catch (error) {
        //Error if user Otp failed into database
        console.error('Error in OTP verification:', error);
        return response(req,res, [error], `Internal server error.`, 500)
    }
}


/**
 * Resend OTP Controller
 * 
 */
const ResendOtpController = async (req: any, res: any) => {
    try {
        const { userId } = req.body;

        const userFoundData = await UserRegistration.findOne({
            where: { userId: userId}
        });

        if(!userFoundData){
            return response(req,res, [], `User not found.`, 401)
        }
        // Check if user exists
        const userData = await UserRegistration.findOne({
            where: { userId: userId, isemailverified: 0 }
        });

        if (!userData) {
            return response(req,res, [], `OTP already verified.`, 200)
        }

        const userIdData = userData?.get('id') as number;
        const firstname = userData?.get('firstname') as string;
        // Calculate 5 minutes ago timestamp
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        // Check for existing valid OTP within 5 minutes
        const existingOtp = await EmailOtpConfig.findOne({
            where: {
                userid: userIdData,
                status: 0, // Unused OTP
                createdAt: {
                    [Op.gte]: fiveMinutesAgo
                }
            },
            order: [['createdAt', 'DESC']]
        });

        let otpToSend: string;

        if (existingOtp) {
            // Use existing OTP if it's still valid (within 5 minutes)
            otpToSend = existingOtp.get('otp') as string;
        } else {
            // Generate new OTP if no valid OTP exists
            otpToSend = generateOTP();
            
            // Save new OTP to database
            await EmailOtpConfig.create({
                userid: userIdData,
                otp: otpToSend,
                status: 0 // Mark as unused
            });
        }

        // Generate email template with OTP
        const customizedEmail = {
            mailSubject: emailVerifyTemplate.mailSubject,
            mailBody: emailVerifyTemplate.mailBody
            .replace('[VAR_OTP]', otpToSend)
            .replace('[Customer_First_Name]', firstname)
        };

        // Send OTP email and handle response
        let sendOTPEmailStatus = sendOTPEmail(userData.get('email'), customizedEmail).then(resp =>{
            if(!resp){
                //console.log("response", resp);
                return response(req,res, [], `Email sending failed.`, 201)
                
            }else{
                return response(req,res, [], `A new OTP has been sent to your email`, 200)
            }
        });

    } catch (error) {
        //console.error('Error in resending OTP:', error);
        return response(req,res, [error], `Internal server error.`, 500)
    }
};

const OtpVerifyForResetPassword = async (req: any, res: any) =>{
    try {
        const { userId, otp, newPassword } = req.body;

        // Find the user by email
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { userId: userId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username']
            }],
            attributes: ['userId', 'email']
        });

        if (!user) {
            return response(req,res, [], `User not found or inactive.`, 401)
        }
        console.log("det", user);
        
        const userIdData = user?.get('userId');

        // Find the latest unused OTP for this user within the last 5 minutes
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        const otpRecord = await ResetPasswordOtpConfig.findOne({
            where: {
                userid: userIdData,
                otp: otp,
                status: 1,
                createdAt: { [Op.gte]: fiveMinutesAgo }
            },
            order: [['createdAt', 'DESC']]
        });

        //console.log(otpRecord);
        
        if (!otpRecord || otpRecord === null) {
            // Check if OTP exists but is expired
            const expiredOtp = await ResetPasswordOtpConfig.findOne({
                where: {
                    userid: userId,
                    otp: otp,
                    status: 1,
                },
                order: [['createdAt', 'DESC']]
            });

            if (expiredOtp) {
                // OTP exists but expired
                return response(req,res, [], `OTP expired. Please request a new one.`, 400)
                
            } else {
                // OTP does not exist or already used
                return response(req,res, [], `The OTP is incorrect || expired.`, 400)
            }
        }

        // OTP is valid, update its status to 1 (used)
        await ResetPasswordOtpConfig.update(
            { status: 1 },
            { where: { id: otpRecord.get('id') } }
        );

        const hashPwd = await PasswordHash(newPassword); 
        console.log("user", userIdData);
        
        await UserLoginModel.update(
            { passwordhash: hashPwd },
            { where: { userId: userIdData } }
        )

        return response(req,res, [], `Password has been updated.`, 200)

    } catch (error) {
        console.error('Error in OTP verification for reset password:', error);
        return response(req,res, [], `Internal server error.`, 500)
    }
}

const OtpVerifyForFogotPassword = async (req: any, res: any) =>{
    try {
        const { userId, otp } = req.body;
        console.log('userId', userId);
        console.log('otp', otp);
        // Find the user by email
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { userId: userId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username']
            }],
            attributes: ['userId', 'email']
        });

        console.log('user', user);
        
        if (!user) {
            return response(req,res, [], `User not found or inactive.`, 401)
        }

        const userIdData = user?.get('userId');

        // Find the latest unused OTP for this user within the last 5 minutes
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        const otpRecord = await ResetPasswordOtpConfig.findOne({
            where: {
                userid: userIdData,
                otp: otp,
                status: 0, // Unused
                createdAt: { [Op.gte]: fiveMinutesAgo }
            },
            order: [['createdAt', 'DESC']]
        });

        console.log('otpRecord', otpRecord);
        
        if (!otpRecord || otpRecord === null) {
            // Check if OTP exists but is expired
            const expiredOtp = await ResetPasswordOtpConfig.findOne({
                where: {
                    userid: userIdData,
                    otp: otp,
                },
                order: [['createdAt', 'DESC']]
            });

            if (expiredOtp) {
                // OTP exists but expired
                return response(req,res, [], `OTP expired. Please request a new one.`, 400)
                
            } else {
                // OTP does not exist or already used
                return response(req,res, [], `The OTP is incorrect or expired.`, 400)
            }
        }

        // OTP is valid, update its status to 1 (used)
        await ResetPasswordOtpConfig.update(
            { status: 1 },
            { where: { id: otpRecord.get('id') } }
        );

        return response(req,res, [], `Otp verify succussfully.`, 200)

    } catch (error) {
        console.error('Error in OTP verification for reset password:', error);
        return response(req,res, [], `Internal server error.`, 500)
    }
}

const ResendForgotPasswordOtpController = async (req: any, res: any) =>{
    try {
        const { userId } = req.body;

        // Find the user by email
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: { userId: userId, isemailverified: 1, isuseractive: 1 },
                attributes: ['id', 'username', 'firstname']
            }],
            attributes: ['userId', 'email']
        });

        if (!user) {
            return response(req,res, [], `User not found or inactive.`, 401)
        }
        //console.log(user);
        
        const userIdData = user?.get('userId');
        const emailId = user?.get('email');
        const userData = user.get('user');
        const firstName = userData ? (userData as any).get('firstname') : undefined;
        console.log(firstName);
        // Find the latest unused OTP for this user within the last 5 minutes
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        // Check for existing valid OTP within 5 minutes
        const existingOtp = await ResetPasswordOtpConfig.findOne({
            where: {
                userid: userIdData,
                //otp: otp,
                status: 0, // Unused
                createdAt: { [Op.gte]: fiveMinutesAgo }
            },
            order: [['createdAt', 'DESC']]
        });

        let otpToSend: string;

        if (existingOtp) {
            // Use existing OTP if it's still valid (within 5 minutes)
            otpToSend = existingOtp.get('otp') as string;
        } else {
            // Generate new OTP if no valid OTP exists
            otpToSend = generateOTP();
            // Save new OTP to database
            await ResetPasswordOtpConfig.create({
                userid: userIdData,
                otp: otpToSend,
                status: 0 // Mark as unused
            });
        }

        const fiveMinutesInMs = 5 * 60 * 1000;
        const expirationTimestamp = Date.now() + fiveMinutesInMs;

        // Create the payload string including the user ID, OTP, and timestamp
        const dataToEncrypt = `${userId}||${otpToSend}||${expirationTimestamp}`;

        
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
            return response(req,res, [], `Email sending failed.`, 201)
        } else {
            return response(req,res, [{userId : userId}], `A password reset code has been sent to your emaila.`, 200)
        }

    } catch (error) {
        console.error('Error in resending OTP:', error);
        return response(req,res, [], `Internal server error`, 500)
    }
}

export {
    OtpVerificationController,
    ResendOtpController,
    OtpVerifyForResetPassword,
    OtpVerifyForFogotPassword,
    ResendForgotPasswordOtpController
};