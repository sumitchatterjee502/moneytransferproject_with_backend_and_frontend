import jwt from 'jsonwebtoken';
import UserRegistration from '../App/model/UserRegistration';
import { Request, Response, NextFunction } from 'express';
import { AesDecryption, blacklistedTokens } from '../Utils/util';
import {response} from '../Helpers/response';
import { AES, enc } from 'crypto-ts';

const AuthenticateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: true, message: 'No token provided', responseData: [] });
            return;
        }
        //const token = authHeader.split(' ')[1];
        const token = authHeader.includes(' ') ? authHeader.split(' ')[1] : authHeader
        if (blacklistedTokens.has(token)) {
            response(req,res, req.body, 'Expired authorization token.', 401);
            return;
        }
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET_KEY || 'default-secret');
        
        let finalUserId = AesDecryption(decoded.userId) as string;

        const user = await UserRegistration.findOne({
            where: { userId: finalUserId, isuseractive: 1 },
            attributes: ['id', 'isuseractive']
        });
        if (!user) {
            res.status(403).json({ error: true, message: 'User is not active or does not exist', responseData: [] });
            return;
        }
        // Optionally attach user info to request
        (req as any).user = user;
        next();
    } catch (error) {
        res.status(401).json({ error: true, message: 'Session Expired', responseData: [error] });
        return;
    }
};

const AuthenticateUserForQueryParams = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: true, message: 'No token provided', responseData: [] });
            return;
        }
        const token = authHeader.split(' ')[1];
        if (blacklistedTokens.has(token)) {
            response(req,res, req.body, 'Expired authorization token.', 401);
            return;
        }
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET_KEY || 'default-secret');
        
        let finalUserId = AesDecryption(decoded.userId) as string;

        const user = await UserRegistration.findOne({
            where: { userId: finalUserId, isuseractive: 1 },
            attributes: ['id', 'isuseractive']
        });
        if (!user) {
            res.status(403).json({ error: true, message: 'User is not active or does not exist', responseData: [] });
            return;
        }
        // Optionally attach user info to request
        (req as any).user = user;
        next();
        
    } catch (error) {
        res.status(401).json({ error: true, message: 'Session Expired', responseData: [error] });
        return;
    }
};

const DecryptResponse = (req: Request, res: Response, next: NextFunction): void => {
    try {
        // Handle different formats of encrypted data
        let encrypted: string | undefined;
        console.log('DecryptResponse: req.body', (req as any).rawBody);
        // Priority 1: Check rawBody first (captured by captureRawBody middleware)
        if ((req as any).rawBody && typeof (req as any).rawBody === 'string') {
            const raw = (req as any).rawBody;
            if (typeof raw === 'string') {
                encrypted = raw.trim();
                // Remove quotes if the string is wrapped in quotes
                if (encrypted && encrypted.startsWith('"') && encrypted.endsWith('"')) {
                    encrypted = encrypted.slice(1, -1);
                }
            }
        }
        // Case 2: req.body is a Buffer (raw body from bodyParser.raw)
        else if (Buffer.isBuffer(req.body)) {
            encrypted = req.body.toString('utf8').trim();
            // Remove quotes if the string is wrapped in quotes
            if (encrypted.startsWith('"') && encrypted.endsWith('"')) {
                encrypted = encrypted.slice(1, -1);
            }
        }
        // Case 3: req.body is a string (raw encrypted data)
        else if (typeof req.body === 'string') {
            encrypted = req.body.trim();
            // Remove quotes if the string is wrapped in quotes
            if (encrypted.startsWith('"') && encrypted.endsWith('"')) {
                encrypted = encrypted.slice(1, -1);
            }
        }
        // Case 4: req.body has an 'encrypted' property (already parsed JSON)
        else if (req.body && typeof req.body === 'object' && req.body.encrypted) {
            encrypted = req.body.encrypted;
        }
        // Case 5: req.body is an object with the encrypted string as a property
        else if (req.body && typeof req.body === 'object') {
            encrypted = req.body.encrypted || req.body.data || req.body.ciphertext;
        }
        
        // If no encrypted data found, proceed without decryption
        if (!encrypted || typeof encrypted !== 'string') {
            console.log('DecryptResponse: No encrypted data found, proceeding without decryption');
            next();
            return;
        }
        
        const AES_KEY = process.env.AES_KEY || 'Sendit@1234';
        if (!AES_KEY) {
            res.status(500).json({ error: true, message: 'AES_KEY is not configured', responseData: [] });
            return;
        }
        
        // The encrypted string is double base64-encoded (from AesEncryption)
        // Step 1: Decode from base64 once to get the CryptoJS format string
        const cryptoJsCiphertext = Buffer.from(encrypted).toString('utf8');
        
        // Step 2: Decrypt using CryptoJS (it expects the base64 string directly)
        const bytes = AES.decrypt(cryptoJsCiphertext, AES_KEY);
        
        // Step 3: Convert decrypted WordArray to UTF-8 string
        const decryptedText = bytes.toString(enc.Utf8);
        
        // Step 4: Parse the decrypted JSON
        const decryptedData = JSON.parse(decryptedText);
        
        // Replace req.body with the decrypted data
        req.body = decryptedData;
        console.log('DecryptResponse: req.body', req.body);
        
        console.log('DecryptResponse: Successfully decrypted request body');
        next();
        return;
    } catch (error: any) {
        console.error('DecryptResponse error:', error);
        res.status(400).json({ 
            error: true, 
            message: 'Failed to decrypt request body', 
            responseData: [error?.message || 'Invalid encrypted data'] 
        });
        return;
    }
}

// Add this before DecryptResponse
const captureRawBody = (req: Request, res: Response, next: NextFunction): void => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
        data += chunk;
    });
    req.on('end', () => {
        (req as any).rawBody = data;
        next();
    });
};

export {
    AuthenticateUser,
    AuthenticateUserForQueryParams,
    DecryptResponse,
    captureRawBody
}; 