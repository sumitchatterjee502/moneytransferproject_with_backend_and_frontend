import { Op } from 'sequelize';
import UserRegistration from '../model/UserRegistration'; // Database Model for user registration
import EmailOtpConfig  from '../model/EmailOtpConfig'; //EmailOtpConfig for Email & Otp
import {sendOTPEmail} from '../../Helpers/sendEmail'; // Email Helper
import {AesDecryption, generateOTP, PasswordHash} from '../../Utils/util'; // OTP Helper
import {emailVerifyTemplate} from '../../config/Maildetails'; // Email Template
import UserLoginModel from '../model/UserLoginModel';
import FileUploadModel from '../model/FileUploadModel';
import { response } from '../../Helpers/response';
import { createCustomerPaymentProfile } from '../../Helpers/paymentGatewayHelper';


//Check emil id is already is registered ===========================
const checkEmailAlreadyRegistered = async (email: any, numData : number) => {
  return await UserRegistration.findOne({
    where: { email: email , isemailverified: numData, usertype:{[Op.in]: ["USER"]}},
    attributes: ['email','id']
  });
};

const generateUniqueUserId = async() => {
    let unique = false;
    let userId = '';
    while (!unique) {
        const randomNum = Math.floor(10000 + Math.random() * 90000);
        userId = `u-${randomNum}`;
        const existingUser = await UserRegistration.findOne({ where: { userId: userId } });
        if (!existingUser) unique = true;
    }
    return userId;
}

//Check is user alreaady registered or create a new user & generate otp & send the otp into the user email
const UserRegistrationController = async (req: any, res: any) => {
    try {
        const { firstName, lastName, email, mobile, password, countryCode } = req.body;
        let responseData = [];
        // Check if email is already registered and verified
        const emailVerified = await checkEmailAlreadyRegistered(email, 1);
        if (emailVerified) {
            return response(req,res, responseData=[], 'Email already registered', 400)
        }

        const mobileVerified = await checkMobileAlreadyRegistered(mobile, 1, countryCode);
        if (mobileVerified) {
            return response(req,res, responseData=[], 'Mobile already registered', 400)
        }
        // Hash password in advance
        const hashPwdPromise = PasswordHash(password);

        // Check if email exists but not verified
        let user = await checkEmailAlreadyRegistered(email, 0);
        const newUserId = await generateUniqueUserId();

        let userDetails: any;
        let upsertData = {
            username: `${firstName} ${lastName}`,
            firstname: firstName,
            lastname: lastName,
            email,
            mobile,
            isuseractive: 1,
            isemailverified: 0,
            usertype: "USER",
            userId: newUserId,
            countryCode : countryCode
        };

        if (user) {
            // Update existing unverified user
            userDetails = await UserRegistration.upsert(
                { ...upsertData, id: user.get('id') },
                { returning: true, conflictFields: ['email', 'id', 'userId', 'usertype'] }
            );
        } else {
            // Create new user
            userDetails = await UserRegistration.upsert(
                upsertData,
                { returning: true, conflictFields: ['email', 'usertype'] }
            );
        }

        // Get user ID from upsert result
        let getUserId: number = userDetails[0]?.get('id') as number;
        let userId: string = userDetails[0]?.get('userId') as string;

        // Wait for password hash if not already resolved
        const hashPwd = await hashPwdPromise;

        // Generate OTP
        let otp = generateOTP();

        // If userId is not found from upsert, try to fetch it directly
        if (!getUserId) {
            const getUserDetails = await UserRegistration.findOne({
                where: { email, isemailverified: 0, usertype: "USER" },
                attributes: ['email', 'id', 'userId']
            });
            getUserId = getUserDetails?.get('id') as number;
            userId = getUserDetails?.get('userId') as string;
            otp = await createOrGetOTP(getUserId);
        }

        if (getUserId) {            
            SetLoginDataAndSendEmail(getUserId, email, hashPwd, otp, userId, res, req);
        } else {
            response(req,res, responseData=[], 'User not registered', 404)
        }
    } catch (error) {
        // Error if user registration failed into database
        //console.error('Error in registration:', error);
        return response(req,res, error, 'Internal server error', 404)
    }
};

const SetLoginDataAndSendEmail = async (getUserId: number, email: string, hashPwd: string, generateOTPData: string, userId:string, res: any, req:any) => {
    try {
        let responseData = [];
        // Upsert login details in a single step
        const loginUpsertData: any = {
            userId: getUserId,
            email,
            passwordhash: hashPwd,
            isloginactive: 0
        };

        // Try to find existing login record to get id
        const existingLogin = await UserLoginModel.findOne({
            where: { userId: getUserId },
            attributes: ['id']
        });

        if (existingLogin) {
            loginUpsertData.id = existingLogin?.get('id');
        }

        await UserLoginModel.upsert(
            loginUpsertData,
            {
                returning: true,
                conflictFields: existingLogin ? ['userId', 'id'] : ['userId']
            }
        );

        // Calculate 5 minutes ago timestamp
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        // Check for existing valid OTP within 5 minutes
        const existingOtp = await EmailOtpConfig.findOne({
            where: {
                userid: getUserId,
                status: 0, // Unused OTP
                createdAt: { [Op.gte]: fiveMinutesAgo }
            },
            order: [['createdAt', 'DESC']]
        });

        // Store OTP in database if not already present
        if (!existingOtp) {
            await EmailOtpConfig.create({
                userid: getUserId,
                otp: generateOTPData,
                status: 0
            });
        }


        // Prepare email template
        const customizedEmail = {
            mailSubject: emailVerifyTemplate.mailSubject,
            mailBody: emailVerifyTemplate.mailBody
                .replace('[VAR_OTP]', generateOTPData)
                .replace('[Customer_First_Name]', req.body.firstName)
        };

        // Send OTP email and handle response
        const resp = await sendOTPEmail(email, customizedEmail);

        if (!resp) {
            return response(req,res, [{ userId: userId }], 'Email sending failed', 201)
        } else {
            return response(req,res, [{ userId: userId }], 'An OTP has been sent to your email', 200)
        }
    } catch (err) {
        //console.error('Error in SetLoginDataAndSendEmail:', err);
        return response(req,res, [err], 'Internal server error', 500)
    }
};

const createOrGetOTP = async(userId: number)=>{
    // Calculate 5 minutes ago timestamp
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Check for existing valid OTP within 5 minutes
    const existingOtp = await EmailOtpConfig.findOne({
        where: {
            userid: userId,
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
        return otpToSend = existingOtp.get('otp') as string;
    } else {
        // Generate new OTP if no valid OTP exists
        return otpToSend = generateOTP();
    }
}

const FetchProfile = async (req: any, res: any) => {
    try {
        let { userId } = req.body;
       
        const user = await UserRegistration.findOne({
            where: { userId: userId },
            attributes: [
                'username', 'firstname', 'lastname', 'email', 'mobile', 'usertype',
                'dob', 'addressone', 'addresstwo', 'city', 'country', 'postalcode', 'countryCode'
            ]
        });
        const profileImage = await FileUploadModel.findOne({
            where : {userId: userId}
        })

        if (user) {

            const responseData = [
                {
                    username: user?.get('username'),
                    firstname: user?.get('firstname'),
                    lastname: user?.get('lastname'),
                    email: user?.get('email'),
                    mobile: user?.get('mobile'),
                    usertype: user?.get('usertype'),
                    dob: user?.get('dob'),
                    addressone: user?.get('addressone'),
                    addresstwo: user?.get('addresstwo'),
                    city: user?.get('city'),
                    country: user?.get('country'),
                    postalcode: user?.get('postalcode'),
                    fileName: profileImage && typeof profileImage.get === 'function' ? profileImage.get('fileName') : null,
                    filePath: profileImage && typeof profileImage.get === 'function' && profileImage.get('filePath')
                        ? `${req.protocol}://${req.get('host')}/${String(profileImage.get('filePath')).replace(/\\/g, '/')}`
                        : null,
                    countryCode: user?.get('countryCode'),
                }
            ]
            
            return response(req,res, responseData, 'Profile fetched successfully', 200)
        } else {
            return response(req,res, [], 'No Details Found', 200)
        }
    } catch (error) {
        return response(req,res, [error], 'Internal server error', 500)
    }
}

const ProfileManagement = async (req: any, res: any) => {
    try {
        const {userId, emailId, mobile, dob, addressone, addresstwo, city, postalCode, country, countryCode} = req.body;

        // Check if user is active and verified in a single query
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: {
                    userId: userId,
                    isemailverified: 1,
                    isuseractive: 1
                },
                attributes: ['id', 'username']
            }],
            where: {isloginactive: 1},
            attributes: ['userId']
        });

        if (!user) {
            return response(req, res, [], 'User not active or blocked', 404)
        }
        
        const userData = user.get('user');
        const loginUserId = userData ? (userData as any).get('id') : undefined;

        // Use Promise.all to run updates in parallel
        await Promise.all([
            UserRegistration.update(
                {
                    email: emailId,
                    mobile,
                    dob,
                    addressone: addressone,
                    addresstwo: addresstwo,
                    city,
                    country,
                    postalcode: postalCode,
                    countryCode: countryCode
                },
                { where: { userId: userId } }
            ),
            UserLoginModel.update(
                { email: emailId },
                { where: { userId : loginUserId } }
            )
        ]);

        // Check if all required fields are present in the user registration table
        const updatedUser = await UserRegistration.findOne({ where: { userId: userId } });

        // Define required fields for profile completion
        const requiredFields = [
            'email',
            'mobile',
            'dob',
            'addressone',
            'city',
            'country',
            'postalcode'
        ];

        // Check if all required fields are non-empty (not null, undefined, or empty string)
        const isProfileComplete = requiredFields.every(field => {
            const value = (updatedUser as any)[field];
            return value !== null && value !== undefined && value !== '';
        });

        // Update profile_complete_status accordingly
        const profileStatus = isProfileComplete ? 1 : 0;
        console.log('Profile completion status for userId', userId, ':', profileStatus);
        await UserRegistration.update(
            { profile_complete_status: profileStatus },
            { where: { userId: userId } }
        );

        //here creation of customer payment gateway profile
        if (isProfileComplete) {
            console.log('Creating customer payment profile for userId:', userId);
            // Call function to create customer profile in payment gateway
             await createCustomerPaymentProfile(userId);
        }

        // Prepare response data with profile completion status
        const responseData = {
            // userId: userId,
            profile_complete_status: profileStatus,
            isProfileComplete: isProfileComplete,
            message: isProfileComplete 
                ? 'Profile completed successfully' 
                : 'Profile updated. Please complete all required fields.'
        };

        return response(req, res, [responseData], 'Profile updated successfully', 200)

    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500)
    }
}

const checkMobileAlreadyRegistered = async (mobile: string, numData : number, countryCode: string) => {
    return await UserRegistration.findOne({
        where: { mobile: mobile , isuseractive: numData, usertype:{[Op.in]: ["USER"]}, countryCode: countryCode},
        attributes: ['mobile','id']
    });
}

export {
    UserRegistrationController,
    ProfileManagement,
    FetchProfile,
    createOrGetOTP
};
