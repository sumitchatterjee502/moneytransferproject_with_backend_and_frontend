import { Op } from "sequelize";
import UserLoginModel from "../../model/UserLoginModel";
import UserRegistration from "../../model/UserRegistration";
import { PasswordVerify, AesDecryption, AesEncryption, blacklistedTokens } from "../../../Utils/util";
import jwt from "jsonwebtoken";
import FileUploadModel from "../../model/FileUploadModel";
import { response } from "../../../Helpers/response";

export const AdminLoginController = async (req: any, res: any) => {
    try {
        if (!req.body) {
            return response(req, res, [], 'Request body is required', 400);
        }
        const { emailId, password } = req.body || {};
        const responseData: any[] = [];

        // Find admin user
        const login = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: {
                    email: emailId,
                    isemailverified: 1,
                    isuseractive: 1,
                    usertype: { [Op.in]: ["ADMIN", "OPERATOR"] }
                },
                attributes: ['id', 'username', 'firstname', 'mobile', 'countryCode', 'usertype', ['userId', 'user_ref']]
            }],
            attributes: ['userId', 'email', 'passwordhash']
        });

        console.log('login', login);
        
        if (!login) {
            return response(req, res, responseData, 'Admin not found or inactive', 401);
        }

        const passwordhash = login?.get('passwordhash');
        const userId = login?.get('userId');
        const userData = login?.get('user');
        const mobile = userData ? (userData as any).get('mobile') : '';
        const countryCode = userData ? (userData as any).get('countryCode') : '';
        const firstname = userData ? (userData as any).get('firstname') : '';
        const user_ref = userData ? (userData as any).get('user_ref') : undefined;
        const usertype = userData ? (userData as any).get('usertype') : '';

        // Verify password
        const isPwdValid = await PasswordVerify(password, passwordhash);
        if (!isPwdValid) {
            return response(req, res, responseData, 'Invalid email or password. Please check your credentials and try again.', 401);
        }

        // Encrypt user_ref for token
        const EncryptedUserId = AesEncryption(user_ref);
        const payload = { userId: EncryptedUserId, emailId };
        const token = jwt.sign(payload, process.env.JWT_SECRET_KEY || 'default-secret', { expiresIn: '30m' });

        // Update auth token and client IP
        await UserLoginModel.update(
            { authToken: token, clientIp: req.ip },
            { where: { userId: userId } }
        );

        // Get profile image
        const profileImage = await FileUploadModel.findOne({ where: { userId: user_ref } });
        const filePath = profileImage && typeof profileImage.get === 'function' && profileImage.get('filePath')
            ? `${req.protocol}://${req.get('host')}/${String(profileImage.get('filePath')).replace(/\\/g, '/')}`
            : null;

        return response(req, res, [{
            token,
            userId: EncryptedUserId,
            countryCode,
            mobile,
            name: firstname,
            usertype,
            filePath
        }], 'login successful', 200);

    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500);
    }
}

export const CheckSessionController = async (req: any, res: any) => {
    try {
        if (!req.body || !req.body.token) {
            return response(req, res, [], 'Token is required', 400);
        }

        const { token } = req.body;

        // Check if token is blacklisted (logged out)
        if (blacklistedTokens.has(token)) {
            return response(req, res, [], 'Session has been terminated', 401);
        }

        // Verify and decode token
        let decoded: any;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET_KEY || 'default-secret');
        } catch (error: any) {
            if (error.name === 'TokenExpiredError') {
                return response(req, res, [], 'Session expired', 401);
            }
            if (error.name === 'JsonWebTokenError') {
                return response(req, res, [], 'Invalid token', 401);
            }
            return response(req, res, [], 'Token verification failed', 401);
        }

        // Decrypt userId from token payload
        const decryptedUserId = AesDecryption(decoded.userId);

        // Verify user still exists and is active
        const userLogin = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: {
                    userId: decryptedUserId,
                    isemailverified: 1,
                    isuseractive: 1,
                    usertype: { [Op.in]: ["ADMIN", "OPERATOR"] }
                },
                attributes: ['id', 'username', 'firstname', 'usertype']
            }],
            where: {
                authToken: token
            },
            attributes: ['userId', 'email', 'authToken']
        });

        if (!userLogin) {
            return response(req, res, [], 'Session invalid or user inactive', 401);
        }

        // Calculate token expiration time
        const expiresAt = decoded.exp ? new Date(decoded.exp * 1000) : null;
        const issuedAt = decoded.iat ? new Date(decoded.iat * 1000) : null;

        return response(req, res, [{
            valid: true,
            userId: decoded.userId,
            emailId: decoded.emailId,
            expiresAt,
            issuedAt,
            usertype: userLogin.get('user') ? (userLogin.get('user') as any).get('usertype') : null
        }], 'Session is valid', 200);

    } catch (error) {
        console.error('Session check error:', error);
        return response(req, res, [error], 'Internal server error', 500);
    }
}