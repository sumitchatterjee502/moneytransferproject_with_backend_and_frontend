import { Response, Request } from 'express';
import ApiLog from '../App/model/ApiLogModel';
import { AES, enc } from 'crypto-ts';

type ResponseData = any;

// Helper to safely stringify objects, avoiding circular structure errors
function safeStringify(obj: any) {
    const seen = new WeakSet();
    return JSON.stringify(obj, function (key, value) {
        if (typeof value === "object" && value !== null) {
            if (seen.has(value)) {
                return "[Circular]";
            }
            seen.add(value);
        }
        return value;
    });
}

const apilogHistory = async (req: any, responseBody: any, status: number, responseData: ResponseData = []) => {
    await ApiLog.create({
        method: req.method,
        url: req.originalUrl,
        headers: req.headers,
        body: req.body,
        userId: req.body?.userId ?? null,
        response: safeStringify(responseData),
        statusCode: status,
    });
}

const response = (req: Request, res: Response, responseData: ResponseData = [], message: string = 'success', status: number = 200): Response => {
    // Example usage of req: log the request method and url
    console.log(`Request: ${req.method} ${req.originalUrl}`);
    apilogHistory(req, res, status, responseData)

    return res.status(status).json({
        // error: status >= 200,
        error: status >= 400,
        message,
        responseData,
        // Optionally, you can include request info in the response if needed
        // request: { method: req.method, url: req.originalUrl }
    });
};

const encryptedResponse = (req: Request, res: Response, responseData: ResponseData = [], message: string = 'success', status: number = 200): Response => {
    console.log(`Request: ${req.method} ${req.originalUrl}`);
    apilogHistory(req, res, status, responseData);
    
    const data = {
        error: status >= 400,
        message,
        responseData,
    };
    
    const AES_KEY = process.env.AES_KEY;
    if (!AES_KEY) {
        throw new Error('AES_KEY is not defined in environment variables');
    }
    
    const ciphertext = Buffer.from(AES.encrypt(JSON.stringify(data), AES_KEY).toString()).toString('base64');
    
    return res.status(status).json({
        encrypted: ciphertext
    });
};

export { response, encryptedResponse };